function calculateGrade(totalMarks, maxMarks = 100) {
  const pct = maxMarks > 0 ? (Number(totalMarks) / Number(maxMarks)) * 100 : 0;
  if (pct >= 90) return { grade: 'O', gradePoints: 10.0, status: 'pass' };
  if (pct >= 80) return { grade: 'A+', gradePoints: 9.0, status: 'pass' };
  if (pct >= 70) return { grade: 'A', gradePoints: 8.0, status: 'pass' };
  if (pct >= 60) return { grade: 'B+', gradePoints: 7.0, status: 'pass' };
  if (pct >= 55) return { grade: 'B', gradePoints: 6.0, status: 'pass' };
  if (pct >= 50) return { grade: 'C', gradePoints: 5.5, status: 'pass' };
  if (pct >= 40) return { grade: 'P', gradePoints: 5.0, status: 'pass' };
  return { grade: 'F', gradePoints: 0.0, status: 'fail' };
}

function computeGpaFromResults(results) {
  let totalWeightedPoints = 0;
  let totalCredits = 0;
  for (const row of results) {
    const credits = Number(row.credits || row.subject_credits || 0);
    const gp = Number(row.grade_points || 0);
    if (credits > 0) {
      totalCredits += credits;
      totalWeightedPoints += credits * gp;
    }
  }
  return totalCredits > 0 ? Number((totalWeightedPoints / totalCredits).toFixed(2)) : 0;
}

module.exports = {
  calculateGrade,
  computeGpaFromResults,
};
