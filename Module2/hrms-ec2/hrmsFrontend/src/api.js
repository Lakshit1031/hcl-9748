const user = '/v1/user/api'
const payroll = '/api/payroll'

async function request(path, body) {
  let response
  try {
    response = await fetch(path, {
      method: body === undefined ? 'GET' : 'POST',
      ...(body === undefined ? {} : {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      signal: AbortSignal.timeout(15000),
    })
  } catch {
    throw new Error('Could not reach HRMS. Check the Gateway and backend services, then retry.')
  }

  const raw = await response.text()
  let data = raw
  try { data = JSON.parse(raw) } catch { /* Some controller responses are plain text. */ }

  if (!response.ok) {
    const reason = data?.message || data?.detail ||
      data?.trace?.split('\n')[0]?.replace(/^.*?Exception:\s*/, '')
    throw new Error(reason || `Request failed (HTTP ${response.status}). Check the service console for details.`)
  }
  if (response.headers.get('content-type')?.includes('text/html')) {
    throw new Error('The server returned a webpage. Check the API proxy and Gateway route.')
  }
  return data
}

export const hrms = {
  employee: async id => {
    const { empId, empName, designation, stack, email } = (await request(`${user}/findbyid/${id}`)) || {}
    if (String(empId) !== String(id)) throw new Error('Employee not found. Check the ID or create an employee first.')
    return { empId, empName, designation, stack, email }
  },
  addEmployee: body => request(`${user}/addemp`, body),
  markAttendance: body => request(`${user}/attendance/markattendance`, body),
  monthly: (id, { month, year }) => request(`${user}/attendance/employee/${id}/monthly?${new URLSearchParams({ month, year })}`),
  salary: id => request(`${payroll}/structure/${id}`),
  addSalary: body => request(`${payroll}/structure`, body),
  history: id => request(`${payroll}/history/${id}`),
  calculate: (id, period) => request(`${payroll}/calculate-from-attendance?${new URLSearchParams({ empId: id, ...period })}`, {}),
}
