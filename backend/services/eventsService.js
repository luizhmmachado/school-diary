const { v4: uuid } = require('uuid');
const { getSupabase } = require('../config/dbClient');

function now() {
  return new Date().toISOString();
}

function normalize(payload = {}) {
  return {
    name: payload.name || 'Evento',
    weight: payload.weight !== undefined ? Number(payload.weight) : null,
    grade: payload.grade !== undefined && payload.grade !== '' ? Number(payload.grade) : null,
    date: payload.date || '',
    time: payload.time || '',
    color: payload.color || 'red-alert',
    classId: payload.classId || '',
  };
}

function toEvent(row) {
  if (!row) return null;

  return {
    userId: row.user_id,
    eventId: row.id,
    classId: row.class_id,
    name: row.name,
    weight: row.weight === null ? null : Number(row.weight),
    grade: row.grade === null ? null : Number(row.grade),
    date: row.event_date,
    time: row.event_time,
    color: row.color,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function createEvent(userId, payload) {
  const data = normalize(payload);
  const createdAt = now();
  const { data: createdEvent, error } = await getSupabase()
    .from('events')
    .insert({
      id: uuid(),
      user_id: userId,
      class_id: data.classId,
      name: data.name,
      weight: data.weight,
      grade: data.grade,
      event_date: data.date,
      event_time: data.time,
      color: data.color,
      created_at: createdAt,
      updated_at: createdAt,
    })
    .select()
    .single();

  if (error) throw error;
  return toEvent(createdEvent);
}

async function updateEvent(userId, eventId, payload) {
  const data = normalize(payload);
  const { data: updatedEvent, error } = await getSupabase()
    .from('events')
    .update({
      class_id: data.classId,
      name: data.name,
      weight: data.weight,
      grade: data.grade,
      event_date: data.date,
      event_time: data.time,
      color: data.color,
      updated_at: now(),
    })
    .eq('user_id', userId)
    .eq('id', eventId)
    .select()
    .single();

  if (error) throw error;
  return toEvent(updatedEvent);
}

async function listEventsByUser(userId) {
  const { data, error } = await getSupabase()
    .from('events')
    .select('id, user_id, class_id, name, weight, grade, event_date, event_time, color, created_at, updated_at')
    .eq('user_id', userId)
    .order('event_date')
    .order('event_time')
    .order('created_at')
    .order('id');

  if (error) throw error;
  return data.map(toEvent);
}

async function deleteEvent(userId, eventId) {
  const { error } = await getSupabase()
    .from('events')
    .delete()
    .eq('user_id', userId)
    .eq('id', eventId);

  if (error) throw error;
}

module.exports = {
  createEvent,
  updateEvent,
  listEventsByUser,
  deleteEvent,
};
