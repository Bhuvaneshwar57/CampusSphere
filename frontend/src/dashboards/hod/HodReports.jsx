import { Download, FileBarChart } from 'lucide-react';
import toast from 'react-hot-toast';
import { downloadApiReport } from '../../services/api';

const REPORT_CARDS = [
  {
    title: 'Department Student Progress & Marks Report',
    desc: 'Includes USN, semester, section, overall attendance %, and average internal assessment marks.',
    csvEndpoint: '/reports/department?type=performance&format=csv',
    pdfEndpoint: '/reports/department?type=performance&format=pdf',
    baseName: 'department_student_progress',
  },
  {
    title: 'Department Attendance Summary Report',
    desc: 'Subject-wise attended vs total sessions for every student across the department.',
    csvEndpoint: '/reports/attendance?format=csv',
    pdfEndpoint: '/reports/attendance?format=pdf',
    baseName: 'department_attendance',
  },
  {
    title: 'Faculty Workload & Allocation Report',
    desc: 'Assigned sections and weekly teaching hours for all department professors.',
    csvEndpoint: '/reports/department?type=workload&format=csv',
    pdfEndpoint: '/reports/department?type=workload&format=pdf',
    baseName: 'faculty_workload',
  },
];

export default function HodReports() {
  const download = (url, name) => {
    downloadApiReport(url, name).catch(() => toast.error('Report generation failed.'));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Department Reports Center</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Generate and export official PDF and CSV reports for department audits.</p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {REPORT_CARDS.map((card) => (
          <div key={card.baseName} className="cs-card flex flex-col justify-between p-6">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
                <FileBarChart className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{card.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{card.desc}</p>
            </div>

            <div className="mt-5 flex gap-2">
              <button onClick={() => download(card.csvEndpoint, `${card.baseName}.csv`)} className="cs-btn-secondary flex-1 py-2 text-xs">
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button onClick={() => download(card.pdfEndpoint, `${card.baseName}.pdf`)} className="cs-btn-primary flex-1 py-2 text-xs">
                <Download className="h-3.5 w-3.5" /> PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
