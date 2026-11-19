import { pool, query } from "../database/pool";
import { AccountRole, resolveAccountRole } from "../common/auth/account-role";
import {
  getJobPipeline,
  getPracticeCoverage,
  getRecentApplications,
  getRecentCompletedInterviews,
  getUnfinishedInterviews,
} from "./dashboard.repository";
import { getProgressSummary } from "./progress.repository";

function iso(value) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function count(value) {
  return Number(value) || 0;
}

type RangeStart = Date | null;
type RangeEnd = Date | null;

const IN_RANGE = (column: string) => `($1::timestamptz IS NULL OR ${column} >= $1) AND ($2::timestamptz IS NULL OR ${column} < $2)`;

async function summaryFor(start: RangeStart, end: RangeEnd) {
  const params = [start ? start.toISOString() : null, end ? end.toISOString() : null];
  const result = await query(
    `SELECT
       (SELECT COUNT(*)::int FROM users WHERE ($2::timestamptz IS NULL OR created_at < $2)) AS total_users,
       (SELECT COUNT(*)::int FROM users WHERE ${IN_RANGE("created_at")}) AS new_users,
       (SELECT COUNT(DISTINCT user_id)::int FROM (
          SELECT user_id FROM interviews
          WHERE ${IN_RANGE("created_at")} OR ${IN_RANGE("started_at")} OR ${IN_RANGE("completed_at")}
          UNION
          SELECT user_id FROM applied_jobs
          WHERE ${IN_RANGE("created_at")}
       ) active) AS active_users,
       (SELECT COUNT(*)::int FROM interviews WHERE ${IN_RANGE("started_at")}) AS interviews_started,
       (SELECT COUNT(*)::int FROM interviews WHERE ${IN_RANGE("completed_at")}) AS interviews_completed,
       (SELECT COUNT(*)::int FROM applied_jobs WHERE ${IN_RANGE("created_at")}) AS applied_jobs`,
    params
  );
  const row = result.rows[0] || {};
  return {
    totalUsers: count(row.total_users),
    newUsers: count(row.new_users),
    activeUsers: count(row.active_users),
    interviewsStarted: count(row.interviews_started),
    interviewsCompleted: count(row.interviews_completed),
    appliedJobs: count(row.applied_jobs),
  };
}

function bucketKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function getAdminStats(start: RangeStart = null, end: RangeEnd = null, prevStart: RangeStart = null, prevEnd: RangeEnd = null) {
  const params = [start ? start.toISOString() : null, end ? end.toISOString() : null];

  // Effective window for the series: for All time start at the earliest activity.
  let effectiveStart = start;
  if (!effectiveStart) {
    const earliest = await query(
      `SELECT LEAST(
         (SELECT MIN(created_at) FROM users),
         (SELECT MIN(created_at) FROM interviews),
         (SELECT MIN(created_at) FROM applied_jobs)
       ) AS earliest`
    );
    effectiveStart = earliest.rows[0]?.earliest ? new Date(earliest.rows[0].earliest) : new Date();
  }
  const effectiveEnd = end || new Date();
  const spanDays = Math.max(1, (effectiveEnd.getTime() - effectiveStart.getTime()) / 86400000);
  const bucket = spanDays > 120 ? "week" : "day";
  const trunc = bucket === "week" ? "week" : "day";

  const [summary, previous, newUsersSeries, activeSeries, interviewSeries, jobSeries, interviewStatus, jobStatus] = await Promise.all([
    summaryFor(start, end),
    prevStart || prevEnd ? summaryFor(prevStart, prevEnd) : Promise.resolve(null),
    query(
      `SELECT to_char(date_trunc('${trunc}', created_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS bucket, COUNT(*)::int AS value
       FROM users WHERE ${IN_RANGE("created_at")} GROUP BY 1`,
      params
    ),
    query(
      `SELECT bucket, COUNT(DISTINCT user_id)::int AS value FROM (
         SELECT to_char(date_trunc('${trunc}', ts AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS bucket, user_id
         FROM (
           SELECT created_at AS ts, user_id FROM interviews
           UNION ALL SELECT started_at, user_id FROM interviews WHERE started_at IS NOT NULL
           UNION ALL SELECT completed_at, user_id FROM interviews WHERE completed_at IS NOT NULL
           UNION ALL SELECT created_at, user_id FROM applied_jobs
         ) events
         WHERE ($1::timestamptz IS NULL OR ts >= $1) AND ($2::timestamptz IS NULL OR ts < $2)
       ) bucketed GROUP BY 1`,
      params
    ),
    query(
      `SELECT
         to_char(date_trunc('${trunc}', started_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS bucket,
         COUNT(*)::int AS started,
         0::int AS completed
       FROM interviews WHERE started_at IS NOT NULL AND ${IN_RANGE("started_at")} GROUP BY 1
       UNION ALL
       SELECT
         to_char(date_trunc('${trunc}', completed_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS bucket,
         0::int AS started,
         COUNT(*)::int AS completed
       FROM interviews WHERE completed_at IS NOT NULL AND ${IN_RANGE("completed_at")} GROUP BY 1`,
      params
    ),
    query(
      `SELECT to_char(date_trunc('${trunc}', created_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS bucket, COUNT(*)::int AS value
       FROM applied_jobs WHERE ${IN_RANGE("created_at")} GROUP BY 1`,
      params
    ),
    query(
      `SELECT status, COUNT(*)::int AS value FROM interviews WHERE ${IN_RANGE("created_at")} GROUP BY status`,
      params
    ),
    query(
      `SELECT status, COUNT(*)::int AS value FROM applied_jobs WHERE ${IN_RANGE("created_at")} GROUP BY status`,
      params
    ),
  ]);

  const byBucket = new Map<string, any>();
  const bucketStart = new Date(Date.UTC(effectiveStart.getUTCFullYear(), effectiveStart.getUTCMonth(), effectiveStart.getUTCDate()));
  if (bucket === "week") {
    const day = bucketStart.getUTCDay();
    bucketStart.setUTCDate(bucketStart.getUTCDate() - (day === 0 ? 6 : day - 1));
  }
  const lastBucket = new Date(Date.UTC(effectiveEnd.getUTCFullYear(), effectiveEnd.getUTCMonth(), effectiveEnd.getUTCDate()));
  if (bucket === "week") {
    const day = lastBucket.getUTCDay();
    lastBucket.setUTCDate(lastBucket.getUTCDate() - (day === 0 ? 6 : day - 1));
  }
  for (let cursor = new Date(bucketStart); cursor <= lastBucket; cursor.setUTCDate(cursor.getUTCDate() + (bucket === "week" ? 7 : 1))) {
    const key = bucketKey(cursor);
    byBucket.set(key, { date: key, newUsers: 0, activeUsers: 0, interviewsStarted: 0, interviewsCompleted: 0, appliedJobs: 0 });
  }
  // If effective end is exactly a bucket start (e.g. range end at midnight), ensure at least one bucket.
  if (!byBucket.size) {
    const key = bucketKey(bucketStart);
    byBucket.set(key, { date: key, newUsers: 0, activeUsers: 0, interviewsStarted: 0, interviewsCompleted: 0, appliedJobs: 0 });
  }
  const apply = (rows: any[], field: string, valueField = "value") => {
    for (const row of rows) {
      const point = byBucket.get(row.bucket);
      if (point) point[field] += count(row[valueField]);
    }
  };
  apply(newUsersSeries.rows, "newUsers");
  apply(activeSeries.rows, "activeUsers");
  apply(jobSeries.rows, "appliedJobs");
  for (const row of interviewSeries.rows) {
    const point = byBucket.get(row.bucket);
    if (point) {
      point.interviewsStarted += count(row.started);
      point.interviewsCompleted += count(row.completed);
    }
  }

  const statusMap = (rows: any[], keys: string[]) =>
    Object.fromEntries(keys.map((key) => [key, count(rows.find((row) => row.status === key)?.value)]));

  return {
    summary,
    previous,
    bucket,
    series: [...byBucket.values()],
    breakdowns: {
      interviewsByStatus: statusMap(interviewStatus.rows, ["created", "in_progress", "completed"]),
      jobsByStatus: statusMap(jobStatus.rows, ["applied", "interviewed", "offered", "rejected"]),
    },
  };
}

export async function listAdminUsers() {
  const result = await query(
    `SELECT
       u.id,
       u.name,
       u.email,
       u.created_at,
       COALESCE(i.interview_count, 0)::int AS interview_count,
       COALESCE(a.applied_job_count, 0)::int AS applied_job_count,
       GREATEST(i.last_activity, a.last_activity) AS last_activity
     FROM users u
     LEFT JOIN (
       SELECT
         user_id,
         COUNT(DISTINCT id)::int AS interview_count,
         MAX(ts) AS last_activity
       FROM (
         SELECT id, user_id, created_at AS ts FROM interviews
         UNION ALL
         SELECT id, user_id, started_at FROM interviews WHERE started_at IS NOT NULL
         UNION ALL
         SELECT id, user_id, completed_at FROM interviews WHERE completed_at IS NOT NULL
       ) events
       GROUP BY user_id
     ) i ON i.user_id = u.id
     LEFT JOIN (
       SELECT user_id, COUNT(*)::int AS applied_job_count, MAX(created_at) AS last_activity
       FROM applied_jobs
       GROUP BY user_id
     ) a ON a.user_id = u.id
     ORDER BY u.created_at DESC`
  );

  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: iso(row.created_at),
    isAdmin: resolveAccountRole(row.email) === AccountRole.Admin,
    interviewCount: count(row.interview_count),
    appliedJobCount: count(row.applied_job_count),
    lastActivityAt: iso(row.last_activity),
  }));
}

export async function updateAdminUser(id, updates: { name: string; email: string }) {
  const result = await query(
    `UPDATE users
     SET name = $2, email = $3, updated_at = now()
     WHERE id = $1
     RETURNING id, name, email, created_at`,
    [id, updates.name, updates.email]
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: iso(row.created_at),
    isAdmin: resolveAccountRole(row.email) === AccountRole.Admin,
  };
}

function answerValues(details, key) {
  if (!Array.isArray(details)) return [];
  const field = details.find((item) => item && item.key === key);
  if (!field || field.answer == null) return [];
  const answers = Array.isArray(field.answer) ? field.answer : [field.answer];
  return answers
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item.value === "string") return item.value.trim();
      return "";
    })
    .filter(Boolean);
}

function firstAnswer(details, keys) {
  for (const key of keys) {
    const values = answerValues(details, key);
    if (values.length) return values;
  }
  return [];
}

function workItems(details) {
  if (!Array.isArray(details)) return [];
  const field = details.find((item) => item && item.key === "workExperience");
  return Array.isArray(field?.answer) ? field.answer : [];
}

function experienceLabel(value) {
  if (!value) return "";
  return /^\d+(\.\d+)?$/.test(value) ? `${value} years` : value;
}

function mapProfile(row) {
  if (!row) return null;
  const details = row.details;
  const jobs = workItems(details);
  const latestTitle = jobs.map((item) => item?.data?.jobTitle).find((title) => typeof title === "string" && title.trim());
  const skillValues = firstAnswer(details, ["skills"]);
  const skills = skillValues.length
    ? skillValues
    : [...new Set(jobs.flatMap((item) => (Array.isArray(item?.data?.skills) ? item.data.skills : []))
        .map((skill) => (typeof skill === "string" ? skill.trim() : ""))
        .filter(Boolean))];

  return {
    updatedAt: iso(row.updated_at),
    currentTitle: firstAnswer(details, ["currentTitle", "desiredPosition"])[0] || (latestTitle ? latestTitle.trim() : ""),
    location: answerValues(details, "location")[0] || "",
    yearsOfExperience: experienceLabel(firstAnswer(details, ["yearsOfExperience", "totalExperience"])[0] || ""),
    skills,
  };
}

export async function getAdminUserDetails(id) {
  const userResult = await query(
    `SELECT id, name, email, created_at, updated_at, last_login_at
     FROM users
     WHERE id = $1`,
    [id]
  );
  const user = userResult.rows[0];
  if (!user) return null;

  const [activityResult, interviewResult, profileResult, pipeline, practice, summary, unfinished, applications, recentInterviews] =
    await Promise.all([
      query(
        `SELECT GREATEST(
           (
             SELECT MAX(ts) FROM (
               SELECT created_at AS ts FROM interviews WHERE user_id = $1
               UNION ALL
               SELECT started_at FROM interviews WHERE user_id = $1 AND started_at IS NOT NULL
               UNION ALL
               SELECT completed_at FROM interviews WHERE user_id = $1 AND completed_at IS NOT NULL
             ) events
           ),
           (SELECT MAX(created_at) FROM applied_jobs WHERE user_id = $1),
           (SELECT MAX(created_at) FROM llm_usage_events WHERE user_id = $1)
         ) AS last_activity`,
        [id]
      ),
      query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status = 'created')::int AS created,
           COUNT(*) FILTER (WHERE status = 'in_progress')::int AS in_progress,
           COUNT(*) FILTER (WHERE status = 'completed')::int AS completed
         FROM interviews
         WHERE user_id = $1`,
        [id]
      ),
      query(`SELECT details, updated_at FROM user_profile WHERE user_id = $1`, [id]),
      getJobPipeline(id),
      getPracticeCoverage(id),
      getProgressSummary(id, null, null),
      getUnfinishedInterviews(id),
      getRecentApplications(id),
      getRecentCompletedInterviews(id),
    ]);

  const interviews = interviewResult.rows[0] || {};
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      isAdmin: resolveAccountRole(user.email) === AccountRole.Admin,
      createdAt: iso(user.created_at),
      updatedAt: iso(user.updated_at),
      lastLoginAt: iso(user.last_login_at),
      lastActivityAt: iso(activityResult.rows[0]?.last_activity),
    },
    jobs: {
      total: pipeline.total,
      byStatus: {
        applied: pipeline.applied,
        interviewed: pipeline.interviewed,
        offered: pipeline.offered,
        rejected: pipeline.rejected,
      },
      practice: {
        jobsWithPractice: practice.jobsWithPractice,
        total: practice.total,
        avgPracticeScore: practice.avgPracticeScore,
      },
    },
    interviews: {
      total: count(interviews.total),
      created: count(interviews.created),
      inProgress: count(interviews.in_progress),
      completed: count(interviews.completed),
      avgOverallScore: summary.avgOverallScore,
      questionsAnswered: summary.questionsAnswered,
      topicsPracticed: summary.topicsPracticed,
      conceptsPracticed: summary.conceptsPracticed,
      unfinished,
    },
    recent: {
      applications,
      interviews: recentInterviews,
    },
    profile: mapProfile(profileResult.rows[0]),
  };
}

export async function deleteAdminUser(id) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`UPDATE interviews SET summary_id = NULL WHERE user_id = $1`, [id]);
    const result = await client.query(`DELETE FROM users WHERE id = $1`, [id]);
    await client.query("COMMIT");
    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
