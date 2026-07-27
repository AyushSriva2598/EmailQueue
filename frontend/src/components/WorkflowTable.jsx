import { Link } from 'react-router-dom';
import StatusPill from './StatusPill';
import ProgressRing from './ProgressRing';

function timeAgo(isoString) {
  const diff = (Date.now() - new Date(isoString).getTime()) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function WorkflowTable({ workflows }) {
  if (!workflows || workflows.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">◇</div>
        <div className="empty-state-text">No workflows yet</div>
      </div>
    );
  }

  return (
    <table className="data-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Status</th>
          <th>Progress</th>
          <th>Created</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {workflows.map((wf) => (
          <tr key={wf.id}>
            <td className="table-name">{wf.name}</td>
            <td><StatusPill status={wf.status} /></td>
            <td><ProgressRing done={wf.steps_done} total={wf.steps_total} /></td>
            <td className="table-mono">{timeAgo(wf.created_at)}</td>
            <td>
              <Link to={`/workflow/${wf.id}`} className="table-link">
                View DAG <span>→</span>
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
