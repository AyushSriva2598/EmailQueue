const BASE = '';

async function fetchJSON(url) {
  const res = await fetch(`${BASE}${url}`);
  if (!res.ok) throw new Error(`API error: ${res.status} ${res.statusText}`);
  return res.json();
}

export async function getOverview() {
  return fetchJSON('/dashboard/api/overview/');
}

export async function getEmailStats() {
  return fetchJSON('/api/v1/health/stats/');
}

export async function getWorkflowDetail(workflowId) {
  return fetchJSON(`/dashboard/api/details/${workflowId}/`);
}
