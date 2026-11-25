const { v4: uuid } = require('uuid');
const { getSupabase } = require('../config/dbClient');

function now() {
  return new Date().toISOString();
}

function normalizeClassInput(payload = {}) {
  return {
    name: payload.name || 'Sem título',
    days: Array.isArray(payload.days) ? payload.days : (payload.days ? [payload.days] : []),
    schedule: payload.schedule || '',
    scheduleByDay: Array.isArray(payload.scheduleByDay)
      ? payload.scheduleByDay.map(s => ({
          date: s.date,
          start: s.start ?? ((s.slots && s.slots[0]?.start) || ''),
          end: s.end ?? ((s.slots && s.slots[0]?.end) || ''),
          slots: Array.isArray(s.slots)
            ? s.slots.map(slot => ({ start: slot.start || '', end: slot.end || '' }))
            : (s.start || s.end ? [{ start: s.start || '', end: s.end || '' }] : []),
        }))
      : [],
    totalClasses: Number(payload.totalClasses) || 0,
    maxAbsences: payload.maxAbsences !== undefined ? Number(payload.maxAbsences) : null,
    minPresence: payload.minPresence !== undefined ? Number(payload.minPresence) : null,
    averageGrade: payload.averageGrade !== undefined ? Number(payload.averageGrade) : null,
    events: Array.isArray(payload.events) ? payload.events : (payload.events ? [payload.events] : []),
    absences: Number(payload.absences) || 0,
  };
}

function toClass(row) {
  if (!row) return null;

  return {
    userId: row.user_id,
    classId: row.id,
    name: row.name,
    days: row.days || [],
    schedule: row.schedule || '',
    scheduleByDay: row.schedule_by_day || [],
    totalClasses: Number(row.total_classes) || 0,
    maxAbsences: row.max_absences === null ? null : Number(row.max_absences),
    minPresence: row.min_presence === null ? null : Number(row.min_presence),
    averageGrade: row.average_grade === null ? null : Number(row.average_grade),
    events: row.events || [],
    absences: Number(row.absences) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function listClasses(userId) {
  const { data, error } = await getSupabase()
    .from('classes')
    .select('id, user_id, name, days, schedule, schedule_by_day, total_classes, max_absences, min_presence, average_grade, events, absences, created_at, updated_at')
    .eq('user_id', userId)
    .order('created_at')
    .order('id');

  if (error) throw error;
  return data.map(toClass);
}

async function createClass(userId, payload) {
  const data = normalizeClassInput(payload);
  const createdAt = now();
  const { data: createdClass, error } = await getSupabase()
    .from('classes')
    .insert({
      id: uuid(),
      user_id: userId,
      name: data.name,
      days: data.days,
      schedule: data.schedule,
      schedule_by_day: data.scheduleByDay,
      total_classes: data.totalClasses,
      max_absences: data.maxAbsences,
      min_presence: data.minPresence,
      average_grade: data.averageGrade,
      events: data.events,
      absences: data.absences,
      created_at: createdAt,
      updated_at: createdAt,
    })
    .select()
    .single();

  if (error) throw error;
  return toClass(createdClass);
}

async function updateClass(userId, classId, payload) {
  const data = normalizeClassInput(payload);
  const { data: updatedClass, error } = await getSupabase()
    .from('classes')
    .update({
      name: data.name,
      days: data.days,
      schedule: data.schedule,
      schedule_by_day: data.scheduleByDay,
      total_classes: data.totalClasses,
      max_absences: data.maxAbsences,
      min_presence: data.minPresence,
      average_grade: data.averageGrade,
      events: data.events,
      absences: data.absences,
      updated_at: now(),
    })
    .eq('user_id', userId)
    .eq('id', classId)
    .select()
    .single();

  if (error) throw error;
  return toClass(updatedClass);
}

async function deleteClass(userId, classId) {
  const { error } = await getSupabase()
    .from('classes')
    .delete()
    .eq('user_id', userId)
    .eq('id', classId);

  if (error) throw error;
  return { success: true };
}

module.exports = {
  listClasses,
  createClass,
  updateClass,
  deleteClass,
};
