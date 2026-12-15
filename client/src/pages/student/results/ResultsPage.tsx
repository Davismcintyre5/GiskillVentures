import { useQuery } from '@tanstack/react-query';
import { getMyResults } from '@/api/student/results';
import { Card, Spinner, Badge, Alert, EmptyState } from '@/components/ui';

export default function ResultsPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['trainee-results'],
    queryFn: getMyResults,
  });

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (isError) return <div className="p-12"><Alert variant="danger" title="Error">{error instanceof Error ? error.message : 'Failed to load'}</Alert></div>;

  const results = data || { quizzes: [], assignments: [], assessments: [] };
  const allResults = [...results.quizzes, ...results.assignments, ...results.assessments];

  if (allResults.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-text">My Results</h1>
          <p className="mt-1 text-sm text-text-muted">View your quiz, assignment, and assessment results.</p>
        </div>
        <Card><EmptyState title="No results yet" description="Complete quizzes and assignments to see your results here." /></Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      <div>
        <h1 className="text-2xl font-bold text-text">My Results</h1>
        <p className="mt-1 text-sm text-text-muted">View your quiz, assignment, and assessment results.</p>
      </div>

      <Card className="overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Type</th>
                <th className="px-5 py-3 font-medium text-text-muted">Title</th>
                <th className="px-5 py-3 font-medium text-text-muted">Course</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Score</th>
                <th className="px-5 py-3 font-medium text-text-muted">Result</th>
                <th className="px-5 py-3 font-medium text-text-muted">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {allResults.map((r: any) => (
                <tr key={r._id} className="hover:bg-surface-muted">
                  <td className="px-5 py-3">
                    <Badge variant="info" className="capitalize">{r.type}</Badge>
                  </td>
                  <td className="px-5 py-3 font-medium text-text">{r.title}</td>
                  <td className="px-5 py-3 text-text-muted">{r.course}</td>
                  <td className="px-5 py-3 text-right font-mono">
                    {r.score != null ? `${r.score}/${r.total}` : '—'}
                    {r.percent != null && <span className="text-xs text-text-muted ml-1">({r.percent}%)</span>}
                  </td>
                  <td className="px-5 py-3">
                    {r.passed === true && <Badge variant="success">Passed</Badge>}
                    {r.passed === false && <Badge variant="danger">Failed</Badge>}
                    {r.passed === undefined && r.percent != null && <Badge variant="default">{r.percent}%</Badge>}
                  </td>
                  <td className="px-5 py-3 text-text-muted">
                    {new Date(r.submittedAt || r.assessedAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}