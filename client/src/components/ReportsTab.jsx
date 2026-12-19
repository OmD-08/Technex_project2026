import React, { useEffect, useState } from 'react';
import { FileBarChart2, Download, Printer } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { apiRequest, getToken } from '../api/client';

export default function ReportsTab({ notify }) {
  const [report, setReport] = useState(null);

  useEffect(() => {
    apiRequest('/api/reports/monthly')
      .then(setReport)
      .catch((err) => notify(err.message));
  }, []);

  async function downloadCsv() {
    try {
      const token = getToken();
      const res = await fetch('/api/reports/monthly/csv', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('CSV export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'CarePilot_R3_Monthly_Report.csv';
      a.click();
      URL.revokeObjectURL(url);
      notify('Monthly report CSV downloaded');
    } catch (err) {
      notify(err.message);
    }
  }

  if (!report) return <div className="card">Generating monthly care report...</div>;

  return (
    <>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title"><FileBarChart2 size={20} /> Monthly Care Report — {report.monthLabel}</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              PS ID: {report.psId} • Patient: <strong>{report.elderName}</strong> (Age {report.elderAge}) • Generated {new Date(report.generatedAt).toLocaleString()}
            </p>
          </div>
          <div className="row-actions no-print">
            <button className="btn btn-secondary btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Print / Save PDF
            </button>
            <button className="btn btn-primary btn-sm" onClick={downloadCsv}>
              <Download size={14} /> Export CSV
            </button>
          </div>
        </div>

        <div className="kpi-grid" style={{ marginBottom: '1.25rem' }}>
          <div className="kpi-card">
            <div className="kpi-label">Medication Adherence</div>
            <div className="kpi-value">{report.medicationSummary.adherenceRate}%</div>
            <div className="kpi-sub">
              {report.medicationSummary.taken} taken • {report.medicationSummary.missed} missed • {report.medicationSummary.lowStockCount} low stock
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Average Vitals ({report.vitalsAverages.readingsCount} logs)</div>
            <div className="kpi-value">{report.vitalsAverages.systolic}/{report.vitalsAverages.diastolic}</div>
            <div className="kpi-sub">Sugar {report.vitalsAverages.bloodSugar} mg/dL • Weight {report.vitalsAverages.weight} kg</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Duty Completion</div>
            <div className="kpi-value">{report.dutySummary.completionRate}%</div>
            <div className="kpi-sub">
              {report.dutySummary.completed}/{report.dutySummary.total} done • {report.dutySummary.escalatedOrReassigned} handovers/escalations
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Safety & Lifestyle</div>
            <div className="kpi-value">{report.emergencySummary.totalSOSAlerts} SOS</div>
            <div className="kpi-sub">
              Diet/Exercise: {report.lifestyleSummary.completedItems}/{report.lifestyleSummary.totalItems} • {report.lifestyleSummary.vaccinationsDueSoon} vaccine due
            </div>
          </div>
        </div>

        <h3 className="card-title" style={{ marginBottom: '0.85rem' }}>Caregiver Accountability Breakdown</h3>
        <div style={{ width: '100%', height: 260, marginBottom: '1rem' }}>
          <ResponsiveContainer>
            <BarChart data={report.caregiverBreakdown}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.2)" />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Legend />
              <Bar dataKey="assigned" name="Assigned Duties" fill="#6c98a3" radius={[4, 4, 0, 0]} />
              <Bar dataKey="completed" name="Completed Duties" fill="#000000" radius={[4, 4, 0, 0]} />
              <Bar dataKey="actions" name="Logged Actions" fill="#b84e31" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Family Member</th>
                <th>Role</th>
                <th>Assigned</th>
                <th>Completed</th>
                <th>Logged Care Actions</th>
              </tr>
            </thead>
            <tbody>
              {report.caregiverBreakdown.map((c) => (
                <tr key={c.name}>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.role}</td>
                  <td>{c.assigned}</td>
                  <td>{c.completed}</td>
                  <td>{c.actions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
