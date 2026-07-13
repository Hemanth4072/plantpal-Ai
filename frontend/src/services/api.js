import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const EDGE_FUNCTION_URL = `${supabaseUrl}/functions/v1`;

export function setAuthToken() {
  // No-op: Supabase client manages auth tokens internally
}

// ─── Auth ───

export async function registerUser(payload) {
  const { data, error } = await supabase.auth.signUp({
    email: payload.email,
    password: payload.password,
    options: { data: { full_name: payload.full_name } },
  });
  if (error) throw error;
  return data;
}

export async function loginUser(payload) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: payload.email,
    password: payload.password,
  });
  if (error) throw error;
  return data;
}

export async function fetchMe() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, created_at')
    .eq('id', user.id)
    .maybeSingle();
  return {
    id: user.id,
    email: user.email,
    full_name: profile?.full_name || user.user_metadata?.full_name || '',
    is_active: true,
    created_at: profile?.created_at || user.created_at,
  };
}

// ─── Dashboard ───

export async function fetchDashboard() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const [plantsResult, diseaseResult, recentResult, notifResult] = await Promise.all([
    supabase.from('plants').select('*').eq('user_id', user.id).order('updated_at', { ascending: false }),
    supabase.from('disease_history').select('disease').eq('user_id', user.id),
    supabase.from('disease_history').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(8),
    supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(15),
  ]);

  const plants = plantsResult.data || [];
  const diseaseRows = diseaseResult.data || [];
  const recent = recentResult.data || [];
  const notifications = notifResult.data || [];

  const total = plants.length;
  const healthy = plants.filter((p) => (p.health_status || '').toLowerCase() === 'healthy').length;
  const attention = plants.filter((p) => ['watch', 'warning', 'monitor'].includes((p.health_status || '').toLowerCase())).length;
  const critical = plants.filter((p) => ['critical', 'diseased', 'infected'].includes((p.health_status || '').toLowerCase())).length;

  const disease_counts = {};
  for (const r of diseaseRows) {
    disease_counts[r.disease] = (disease_counts[r.disease] || 0) + 1;
  }

  const recent_predictions = recent.map((r) => ({
    id: r.id,
    disease: r.disease,
    confidence: r.confidence,
    created_at: r.created_at,
    plant_id: r.plant_id,
  }));

  // 14-day trend
  const trendStart = new Date();
  trendStart.setDate(trendStart.getDate() - 13);
  const trendMap = {};
  for (const r of diseaseRows.length ? (recentResult.data || []) : []) {
    const d = (r.created_at || '').slice(0, 10);
    trendMap[d] = (trendMap[d] || 0) + 1;
  }
  // Count all disease_history by date for trend
  const { data: allHistory } = await supabase
    .from('disease_history')
    .select('created_at')
    .eq('user_id', user.id)
    .gte('created_at', trendStart.toISOString());
  const trendMapFull = {};
  for (const r of allHistory || []) {
    const d = (r.created_at || '').slice(0, 10);
    trendMapFull[d] = (trendMapFull[d] || 0) + 1;
  }
  const trend = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(trendStart);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    trend.push({ date: key, scans: trendMapFull[key] || 0 });
  }

  // Smart recommendations
  const recommendations = [];
  const today = new Date().toISOString().slice(0, 10);
  for (const p of plants) {
    const status = (p.health_status || 'healthy').toLowerCase();
    if (['critical', 'diseased', 'infected'].includes(status)) {
      recommendations.push({
        plant_id: p.id,
        plant_name: p.name,
        type: 'health',
        title: 'Urgent plant check',
        detail: `${p.name} may need inspection and possible treatment.`,
      });
    }
    if (p.next_water_due && p.next_water_due <= today) {
      recommendations.push({
        plant_id: p.id,
        plant_name: p.name,
        type: 'water',
        title: 'Watering due',
        detail: `Water ${p.name} and log the care event in the dashboard.`,
      });
    }
    if (p.soil_ph != null && (p.soil_ph < 5.5 || p.soil_ph > 7.5)) {
      recommendations.push({
        plant_id: p.id,
        plant_name: p.name,
        type: 'soil',
        title: 'Soil pH adjustment',
        detail: 'Test soil and amend with lime (raise pH) or sulfur/peat (lower pH) per species.',
      });
    }
    if (p.humidity_pct != null && p.humidity_pct < 40) {
      recommendations.push({
        plant_id: p.id,
        plant_name: p.name,
        type: 'humidity',
        title: 'Low humidity',
        detail: 'Group plants, use pebble trays or a humidifier for sensitive foliage.',
      });
    }
  }

  return {
    total_plants: total,
    healthy,
    attention,
    critical,
    disease_counts,
    recent_predictions,
    notifications: notifications.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      category: n.category,
      is_read: n.is_read,
      created_at: n.created_at,
    })),
    plants,
    trend,
    recommendations: recommendations.slice(0, 12),
  };
}

// ─── Disease Detection ───

export async function predictDisease(formData) {
  const file = formData.get('file');
  const plantId = formData.get('plant_id');
  const fd = new FormData();
  if (file) fd.append('file', file);
  if (plantId) fd.append('plant_id', plantId);

  const { data: session } = await supabase.auth.getSession();
  const token = session?.session?.access_token;
  if (!token) throw new Error('Not authenticated');

  const res = await fetch(`${EDGE_FUNCTION_URL}/predict-disease`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: supabaseAnonKey,
    },
    body: fd,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw { response: { data: err, status: res.status } };
  }
  return res.json();
}

// ─── Chat ───

export async function sendChat(message) {
  const { data: session } = await supabase.auth.getSession();
  const token = session?.session?.access_token;
  if (!token) throw new Error('Not authenticated');

  const res = await fetch(`${EDGE_FUNCTION_URL}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      apikey: supabaseAnonKey,
    },
    body: JSON.stringify({ message }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw { response: { data: err, status: res.status } };
  }
  return res.json();
}

export async function fetchChatStatus() {
  return { ollama_available: false, model: null, detail: 'Cloud mode — keyword-based assistant' };
}

const TOKEN_KEY = 'plantpal_token';

export async function streamChat(message, { onToken, onDone, onError }) {
  try {
    const data = await sendChat(message);
    onToken?.(data.reply);
    onDone?.();
  } catch (err) {
    onError?.(err);
  }
}

// ─── Upload ───

export async function uploadImage(file) {
  const fileName = `${crypto.randomUUID()}.${file.name.split('.').pop() || 'jpg'}`;
  const { error } = await supabase.storage.from('plant-uploads').upload(fileName, file, {
    contentType: file.type || 'image/jpeg',
  });
  if (error) throw error;
  const { data } = supabase.storage.from('plant-uploads').getPublicUrl(fileName);
  return { file_url: data.publicUrl, filename: fileName };
}

// ─── Plants ───

export async function fetchPlants() {
  const { data, error } = await supabase.from('plants').select('*').order('name');
  if (error) throw error;
  return data;
}

export async function createPlant(payload) {
  const { data, error } = await supabase.from('plants').insert({
    name: payload.name.trim(),
    species: payload.species?.trim() || null,
    location: payload.location?.trim() || null,
    watering_interval_days: payload.watering_interval_days || 7,
    notes: payload.notes || null,
    health_status: 'healthy',
  }).select().single();
  if (error) throw error;
  return data;
}

export async function updatePlant(id, payload) {
  const updateData = {};
  for (const [k, v] of Object.entries(payload)) {
    if (v !== undefined) {
      updateData[k] = typeof v === 'string' ? v.trim() : v;
    }
  }
  const { data, error } = await supabase.from('plants').update(updateData).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

// ─── Disease History ───

export async function fetchDiseaseHistory() {
  const { data, error } = await supabase
    .from('disease_history')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data;
}

// ─── Notifications ───

export async function fetchNotifications() {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function markNotificationRead(id) {
  const { data, error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function markAllNotificationsRead() {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .neq('is_read', true);
  if (error) throw error;
  return { ok: true };
}

// ─── Static URL helper ───

export function staticUrl(relPath) {
  if (!relPath) return '';
  if (relPath.startsWith('http')) return relPath;
  return relPath;
}
