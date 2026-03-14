import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../utils/api';
import { CheckCircle, AlertTriangle, Check } from 'lucide-react';

function ScoreRow({ label, score, max, avg, color }) {
  const pct = Math.min((score / max) * 100, 100);
  return (
    <div style={{ marginBottom: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
        <span style={{ color: '#6b7280', fontWeight: 500 }}>{label}</span>
        <span style={{ fontWeight: 600, color: '#111827' }}>{score} / {max}</span>
      </div>
      <div className="score-track">
        <div className="score-fill" style={{ width: `${pct}%`, background: color }}></div>
      </div>
      {avg != null && <div style={{ fontSize: '0.6875rem', color: '#9ca3af', marginTop: '0.125rem' }}>Placed avg: {avg}</div>}
    </div>
  );
}

function Gauge({ probability }) {
  const pct = Math.round(probability * 100);
  const r = 54, c = 2 * Math.PI * r, off = c - (pct / 100) * c;
  const col = pct >= 60 ? '#22c55e' : pct >= 40 ? '#f59e0b' : '#ef4444';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg width="140" height="140" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="#f3f4f6" strokeWidth="10" />
        <circle cx="70" cy="70" r={r} fill="none" stroke={col} strokeWidth="10"
          strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s ease' }} />
      </svg>
      <div style={{ marginTop: '-96px', textAlign: 'center', marginBottom: '36px' }}>
        <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{pct}%</div>
        <div style={{ fontSize: '0.625rem', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Probability</div>
      </div>
    </div>
  );
}

export default function Result() {
  const { studentId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('overview');

  useEffect(() => {
    api.predict(studentId)
      .then(d => { setData(d); setLoading(false); })
      .catch(err => {
        api.getStudent(studentId).then(s => {
          if (s.mlProbability != null) {
            setData({ student: s, prediction: { probability: s.mlProbability, prediction: s.mlPrediction }, geminiFeedback: s.geminiFeedbackParsed, scoreBreakdown: null });
          } else setError(err.message);
          setLoading(false);
        }).catch(() => { setError(err.message); setLoading(false); });
      });
  }, [studentId]);

  if (loading) return (
    <div className="page-center">
      <div style={{ textAlign: 'center' }} className="anim-in">
        <div className="spinner" style={{ margin: '0 auto 1rem' }}></div>
        <h2 style={{ fontWeight: 600 }}>Generating Results</h2>
        <p style={{ color: '#6b7280', fontSize: '0.875rem', marginTop: '0.25rem' }}>AI is analyzing your performance...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="page-center">
      <div className="card" style={{ maxWidth: '400px', textAlign: 'center' }}>
        <h2 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Error</h2>
        <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>{error}</p>
      </div>
    </div>
  );

  const { student: s, prediction: pred, geminiFeedback: f, scoreBreakdown: sb } = data;
  const placed = pred?.prediction === 'Placed';
  const fb = f || {};

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: '3rem' }}>
      {/* Header */}
      <div style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)', padding: '1.25rem 2rem' }}>
        <div style={{ maxWidth: '960px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{s.name}</h1>
            <p style={{ fontSize: '0.8125rem', color: '#9ca3af' }}>
              Evaluation completed · {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <span className={`badge ${placed ? 'badge-placed' : 'badge-notplaced'}`} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.75rem', padding: '0.375rem 0.75rem' }}>
            {placed ? <><CheckCircle size={14} /> Likely Placed</> : <><AlertTriangle size={14} /> Needs Improvement</>}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: '960px', margin: '0 auto', padding: '0 2rem' }}>
          <div className="tab-bar" style={{ borderBottom: 'none' }}>
            {[['overview', 'Overview'], ['feedback', 'AI Feedback'], ['plan', '30-Day Plan']].map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className={`tab-item ${tab === k ? 'active' : ''}`}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '960px', margin: '0 auto', padding: '1.5rem 2rem' }}>
        {tab === 'overview' && (
          <div className="anim-fade" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Row 1: Gauge + Scores */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
              <div className="card" style={{ textAlign: 'center' }}>
                <div className="section-label">Placement Probability</div>
                <Gauge probability={pred.probability} />
              </div>
              <div className="card">
                <div className="section-label">Score Breakdown</div>
                <ScoreRow label="Aptitude" score={sb?.aptitude?.mapped || s.aptitudeTestScore || 0} max={90} avg={84.46} color="#3b82f6" />
                <ScoreRow label="Coding" score={sb?.coding?.total ?? s.codingTotalScore ?? 0} max={30} avg={21} color="#22c55e" />
                <ScoreRow label="Communication" score={sb?.communication?.mapped || s.softSkillsRating || 0} max={4.8} avg={4.53} color="#8b5cf6" />
                <ScoreRow label="CGPA" score={s.cgpa} max={9.1} avg={8.02} color="#f59e0b" />
              </div>
            </div>

            {/* Coding detail */}
            <div className="card">
              <div className="section-label">Coding Breakdown</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                {[['Q1 · Easy', s.codingQ1Score], ['Q2 · Medium', s.codingQ2Score], ['Q3 · Hard', s.codingQ3Score]].map(([l, v], i) => (
                  <div key={i} style={{ background: 'var(--card)', borderRadius: '0.5rem', padding: '1rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{v ?? 0}<span style={{ fontSize: '0.875rem', color: '#9ca3af', fontWeight: 400 }}>/10</span></div>
                    <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.125rem' }}>{l}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Profile */}
            <div className="card">
              <div className="section-label">Profile</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                {[`CGPA ${s.cgpa}`, `SSC ${s.sscMarks}%`, `HSC ${s.hscMarks}%`,
                  `${s.internships} internship${s.internships !== 1 ? 's' : ''}`,
                  `${s.projects} project${s.projects !== 1 ? 's' : ''}`,
                  `${s.workshopsCertifications} workshop${s.workshopsCertifications !== 1 ? 's' : ''}`,
                  `Extracurricular: ${s.extracurricularActivities}`, `Training: ${s.placementTraining}`
                ].map((item, i) => <span key={i} className="badge badge-neutral">{item}</span>)}
              </div>
            </div>

            {/* Summary */}
            {fb.overallSummary && (
              <div className="card" style={{ borderLeft: `3px solid ${placed ? '#22c55e' : '#f59e0b'}` }}>
                <p style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.7 }}>{fb.overallSummary}</p>
              </div>
            )}

            {/* Strengths */}
            {fb.strengths?.length > 0 && (
              <div className="card">
                <div className="section-label">Strengths</div>
                <ul style={{ listStyle: 'none', padding: 0 }}>
                  {fb.strengths.map((str, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.9375rem', color: '#374151', marginBottom: '0.5rem' }}>
                      <Check size={18} color="var(--success)" style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {tab === 'feedback' && (
          <div className="anim-fade" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {fb.areasOfImprovement?.map((area, i) => (
              <div key={i} className="card">
                <h3 style={{ fontWeight: 600, marginBottom: '0.75rem' }}>{area.area}</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  {[['Current', area.currentStatus, 'rgba(220, 38, 38, 0.1)', 'var(--danger)'], ['Gap', area.gap, 'rgba(217, 119, 6, 0.1)', 'var(--warn)'], ['Target', area.target, 'rgba(22, 163, 74, 0.1)', 'var(--success)']].map(([lbl, val, bg, col], j) => (
                    <div key={j} style={{ background: bg, borderRadius: '0.5rem', padding: '0.75rem', textAlign: 'center' }}>
                      <div style={{ fontSize: '0.6875rem', color: '#9ca3af' }}>{lbl}</div>
                      <div style={{ fontSize: '0.875rem', fontWeight: 600, color: col }}>{val}</div>
                    </div>
                  ))}
                </div>
                <p style={{ fontSize: '0.875rem', color: '#374151', lineHeight: 1.6 }}>{area.actionPlan}</p>
              </div>
            ))}

            {[['Coding', fb.codingFeedback], ['Communication', fb.communicationFeedback], ['Aptitude', fb.aptitudeFeedback],
              ['Academic', fb.academicFeedback], ['Company Tier', fb.companyTierRecommendation]
            ].filter(([, v]) => v).map(([title, content], i) => (
              <div key={i} className="card">
                <div className="section-label">{title}</div>
                <p style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.7 }}>{content}</p>
              </div>
            ))}

            {fb.motivationalClose && (
              <div className="card" style={{ borderLeft: '3px solid #3b82f6', background: '#f8fafc' }}>
                <p style={{ fontSize: '0.9375rem', color: '#374151', fontStyle: 'italic', lineHeight: 1.7 }}>{fb.motivationalClose}</p>
              </div>
            )}
          </div>
        )}

        {tab === 'plan' && (
          <div className="anim-fade">
            <div className="card">
              <div className="section-label">30-Day Improvement Plan</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {fb.thirtyDayPlan?.map((week, i) => (
                  <div key={i} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <div style={{ width: '2.25rem', height: '2.25rem', borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, color: '#2563eb', flexShrink: 0 }}>
                      W{i + 1}
                    </div>
                    <div style={{ flex: 1, background: 'var(--card)', borderRadius: '0.5rem', padding: '0.875rem 1rem' }}>
                      <p style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.6 }}>{week}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
