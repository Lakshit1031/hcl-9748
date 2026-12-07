import { useState } from 'react'
import { hrms } from './api'

const today = new Date()
const currentPeriod = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0')].join('-')
const dateToday = currentPeriod + '-' + String(today.getDate()).padStart(2, '0')
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
const navigation = [
  ['Overview', '◫'], ['Employees', '♙'], ['Attendance', '◷'], ['Payroll', '▤'],
]
const descriptions = {
  Overview: 'Manage employee records, attendance and payroll from one workspace.',
  Employees: 'Open an employee profile or add someone to the team.',
  Attendance: 'Record a workday and review monthly attendance.',
  Payroll: 'Manage salary structures and calculate pay from attendance.',
}
const salaryFields = [
  ['basicSalary', 'Basic salary'], ['hra', 'House rent allowance'],
  ['otherAllowance', 'Other allowance'], ['pf', 'Provident fund'], ['esi', 'ESI'],
]

function Field({ label, name, type = 'text', ...props }) {
  return <label className="field"><span>{label}</span><input name={name} type={type} required {...props} /></label>
}

function Card({ title, description, children }) {
  return <section className="card"><h2>{title}</h2>{description && <p className="muted">{description}</p>}{children}</section>
}

function Form({ onSubmit, label, children }) {
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    setBusy(true)
    setNotice(null)
    try {
      const message = await onSubmit(fields)
      if (message) setNotice({ message })
    } catch (error) {
      setNotice({ message: error.message, error: true })
    } finally {
      setBusy(false)
    }
  }
  return <form onSubmit={submit}>
    <fieldset disabled={busy}>{children}<button className="button" type="submit">{busy ? 'Working…' : label}</button></fieldset>
    {notice && <p role={notice.error ? 'alert' : 'status'} className={notice.error ? 'notice error' : 'notice'}>{notice.message}</p>}
  </form>
}

function periodOf(value) {
  const [year, month] = value.split('-')
  return { month: Number(month), year: Number(year) }
}

function EmployeeLookup({ select }) {
  return <Card title="Employee lookup" description="Enter an employee ID to open their workspace.">
    <Form label="Open employee" onSubmit={async ({ id }) => select(await hrms.employee(id))}>
      <Field label="Employee ID" name="id" type="number" min="1" placeholder="e.g. 101" />
    </Form>
  </Card>
}

function Employees({ select }) {
  return <div className="grid">
    <EmployeeLookup select={select} />
    <Card title="Add employee">
      <Form label="Create employee" onSubmit={async data => {
        const id = Number(data.empId)
        const reply = await hrms.addEmployee({ ...data, empId: id })
        if (typeof reply === 'string' && /already|exists|duplicate/i.test(reply)) throw new Error(reply)
        select(await hrms.employee(id))
        return 'Employee profile opened.'
      }}>
        <div className="fields">
          <Field label="Employee ID" name="empId" type="number" min="1" />
          <Field label="Full name" name="empName" />
          <Field label="Designation" name="designation" />
          <Field label="Technology stack" name="stack" />
          <Field label="Email" name="email" type="email" />
          <Field label="Password" name="password" type="password" autoComplete="new-password" />
        </div>
      </Form>
    </Card>
  </div>
}

function Attendance({ id, onCount }) {
  const [summary, setSummary] = useState(null)
  return <div className="grid">
    <Card title="Mark attendance">
      <Form label="Save attendance" onSubmit={async data => {
        if (data.outTime <= data.inTime) throw new Error('Clock-out must be after clock-in.')
        await hrms.markAttendance({
          employee: { empId: id }, attendancedate: data.date,
          inTime: data.date + 'T' + data.inTime, outTime: data.date + 'T' + data.outTime,
          comment: data.comment,
        })
        const result = await hrms.monthly(id, periodOf(data.date.slice(0, 7)))
        setSummary(result)
        onCount(result)
        return 'Attendance submitted. The monthly total has been refreshed.'
      }}>
        <Field label="Attendance date" name="date" type="date" defaultValue={dateToday} />
        <div className="fields">
          <Field label="Clock-in" name="inTime" type="time" defaultValue="09:00" />
          <Field label="Clock-out" name="outTime" type="time" defaultValue="18:00" />
        </div>
        <Field label="Note (optional)" name="comment" required={false} />
      </Form>
    </Card>
    <Card title="Monthly attendance">
      <Form label="View attendance" onSubmit={async ({ month }) => {
        const result = await hrms.monthly(id, periodOf(month))
        setSummary(result)
        onCount(result)
      }}>
        <Field label="Month" name="month" type="month" defaultValue={currentPeriod} />
      </Form>
      {summary && <div className="result"><strong>{summary.presentDays}</strong><span>Present days · {summary.month}/{summary.year}</span></div>}
    </Card>
  </div>
}

function Payroll({ id }) {
  const [salary, setSalary] = useState(null)
  const [history, setHistory] = useState(null)
  const [latest, setLatest] = useState(null)
  return <div className="grid">
    <Card title="Salary structure" description="Each employee can have one salary structure.">
      <Form label="Load saved structure" onSubmit={async () => setSalary(await hrms.salary(id))} />
      {salary && <dl className="details">{salaryFields.map(([key, label]) =>
        <div key={key}><dt>{label}</dt><dd>{currency.format(salary[key])}</dd></div>)}</dl>}
      <details className="disclosure"><summary>Create salary structure</summary>
        <Form label="Save structure" onSubmit={async data => {
          setSalary(await hrms.addSalary({ employeeId: id, ...data }))
          return 'Salary structure saved.'
        }}>
          <div className="fields">{salaryFields.map(([name, label]) =>
            <Field key={name} name={name} label={label} type="number" min="0" step="0.01" defaultValue={name === 'basicSalary' ? '' : '0'} />)}</div>
        </Form>
      </details>
    </Card>
    <Card title="Calculate payroll" description="Uses recorded attendance and the saved salary structure.">
      <Form label="Calculate and save" onSubmit={async ({ month, totalWorkingDays }) => {
        const period = periodOf(month)
        const summary = await hrms.monthly(id, period)
        if (summary.presentDays === 0) throw new Error('No present days for this period. Check monthly attendance before calculating payroll.')
        if (summary.presentDays > Number(totalWorkingDays)) throw new Error('Working days must cover all recorded present days.')
        const result = await hrms.calculate(id, { ...period, totalWorkingDays })
        setLatest(result)
        setHistory(records => records ? [result, ...records] : null)
        return 'Payroll calculated and saved.'
      }}>
        <div className="fields">
          <Field label="Payroll month" name="month" type="month" defaultValue={currentPeriod} />
          <Field label="Working days" name="totalWorkingDays" type="number" min="1" max="31" defaultValue="22" />
        </div>
      </Form>
      {latest && <div className="result"><strong>{currency.format(latest.netSalary)}</strong><span>Net pay · {latest.presentDays} present days</span></div>}
    </Card>
    <div className="wide"><Card title="Payroll history">
      <Form label="Load history" onSubmit={async () => setHistory(await hrms.history(id))} />
      {history && (history.length ? <div className="table-wrap"><table>
        <thead><tr><th>Period</th><th>Present days</th><th>Working days</th><th>Net salary</th></tr></thead>
        <tbody>{history.map(row => <tr key={`${row.year}-${row.month}`}><td>{row.month}/{row.year}</td><td>{row.presentDays}</td><td>{row.totalWorkingDays}</td><td>{currency.format(row.netSalary)}</td></tr>)}</tbody>
      </table></div> : <p className="muted">No payroll records for this employee.</p>)}
    </Card></div>
  </div>
}

export default function App() {
  const [page, setPage] = useState('Overview')
  const [employee, setEmployee] = useState(null)
  const [attendance, setAttendance] = useState(null)
  const select = value => { setEmployee(value); setAttendance(null) }
  return <div className="layout">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">H</span><div>HRMS<small>People operations</small></div></div>
      <nav aria-label="Workspace">{navigation.map(([label, icon]) =>
        <button key={label} className={page === label ? 'active' : ''} aria-current={page === label ? 'page' : undefined} onClick={() => setPage(label)}>
          <span aria-hidden="true">{icon}</span>{label}
        </button>)}</nav>
      <div className="sidebar-footer">Employee workspace</div>
    </aside>
    <main>
      <header className="top"><span>Workspace <b>/</b> {page}</span>{employee && <button className="link" onClick={() => setPage('Employees')}>Employee #{employee.empId} · Switch</button>}</header>
      <div className="content">
        <h1>{page}</h1><p className="intro">{descriptions[page]}</p>
        {page === 'Overview' && <>
          <section className="hero">
            <div><h2>{employee ? employee.empName : 'People, attendance and pay'}</h2>
            <p>{employee ? employee.designation || 'Employee profile' : 'Open an employee profile to get started.'}</p>
            <button className="button" onClick={() => setPage(employee ? 'Attendance' : 'Employees')}>{employee ? 'View attendance' : 'Find an employee'} <span aria-hidden="true">→</span></button></div>
          </section>
          <div className="overview-grid">
            <Card title="Employee profile">{employee ? <dl className="details">
              <div><dt>Employee ID</dt><dd>{employee.empId}</dd></div>
              <div><dt>Email</dt><dd>{employee.email || '—'}</dd></div>
              <div><dt>Stack</dt><dd>{employee.stack || '—'}</dd></div>
            </dl> : <p className="muted">No employee selected.</p>}</Card>
            <Card title="Attendance">{attendance ? <div className="result"><strong>{attendance.presentDays}</strong><span>Present days · {attendance.month}/{attendance.year}</span></div> : <p className="muted">Load a month to see present days.</p>}
              <button className="link" onClick={() => setPage('Attendance')}>Open attendance →</button></Card>
            <Card title="Payroll"><p className="muted">View salary details and saved payroll records.</p><button className="link" onClick={() => setPage('Payroll')}>Open payroll →</button></Card>
          </div>
        </>}
        {page === 'Employees' && <Employees select={select} />}
        {(page === 'Attendance' || page === 'Payroll') && !employee && <EmployeeLookup select={select} />}
        {page === 'Attendance' && employee && <Attendance key={employee.empId} id={employee.empId} onCount={setAttendance} />}
        {page === 'Payroll' && employee && <Payroll key={employee.empId} id={employee.empId} />}
      </div>
    </main>
  </div>
}
