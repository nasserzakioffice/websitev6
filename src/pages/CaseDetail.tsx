import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { CaseWithClient, Session } from '../types/database';
import { ArrowLeft, Calendar, Plus } from 'lucide-react';
import { SessionModal } from '../components/SessionModal';
import { FileList } from '../components/FileList';

export function CaseDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [caseData, setCaseData] = useState<CaseWithClient | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);

  useEffect(() => {
    if (user && id) {
      loadCaseDetails();
    }
  }, [user, id]);

  const loadCaseDetails = async () => {
    if (!user || !id) return;

    try {
      const [caseRes, sessionsRes] = await Promise.all([
        supabase
          .from('cases')
          .select('*, clients(*)')
          .eq('id', id)
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('sessions')
          .select('*')
          .eq('case_id', id)
          .eq('user_id', user.id)
          .order('scheduled_date', { ascending: false }),
      ]);

      if (caseRes.error) throw caseRes.error;
      setCaseData(caseRes.data as CaseWithClient);
      setSessions(sessionsRes.data || []);
    } catch (error) {
      console.error('Error loading case details:', error);
    } finally {
      setLoading(false);
    }
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600">Case not found</p>
        <Link to="/cases" className="mt-4 inline-block text-slate-900 hover:underline">
          Back to cases
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/cases"
          className="inline-flex items-center space-x-2 text-slate-600 hover:text-slate-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Cases</span>
        </Link>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h1 className="text-3xl font-bold text-slate-900 mb-4">{caseData.title}</h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium text-slate-700">Case Number:</span>
              <span className="ml-2 text-slate-600">{caseData.case_number}</span>
            </div>
            <div>
              <span className="font-medium text-slate-700">Status:</span>
              <span className="ml-2 text-slate-600">{caseData.status}</span>
            </div>
            <div>
              <span className="font-medium text-slate-700">Type:</span>
              <span className="ml-2 text-slate-600">{caseData.case_type}</span>
            </div>
            <div>
              <span className="font-medium text-slate-700">Client:</span>
              <span className="ml-2 text-slate-600">{caseData.clients.name}</span>
            </div>
            <div>
              <span className="font-medium text-slate-700">Opened:</span>
              <span className="ml-2 text-slate-600">
                {new Date(caseData.opened_date).toLocaleDateString()}
              </span>
            </div>
            {caseData.closed_date && (
              <div>
                <span className="font-medium text-slate-700">Closed:</span>
                <span className="ml-2 text-slate-600">
                  {new Date(caseData.closed_date).toLocaleDateString()}
                </span>
              </div>
            )}
          </div>

          {caseData.description && (
            <div className="mt-4">
              <span className="font-medium text-slate-700">Description:</span>
              <p className="mt-2 text-slate-600">{caseData.description}</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-slate-900 flex items-center">
              <Calendar className="w-5 h-5 mr-2" />
              Sessions
            </h2>
            <button
              onClick={() => setSessionModalOpen(true)}
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          {sessions.length === 0 ? (
            <p className="text-slate-600 text-center py-8">No sessions scheduled</p>
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => (
                <div key={session.id} className="p-3 border border-slate-200 rounded-lg">
                  <p className="font-medium text-slate-900">{session.title}</p>
                  <p className="text-sm text-slate-600">{session.session_type}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date(session.scheduled_date).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <FileList entityId={id!} entityType="case" />
        </div>
      </div>

      {sessionModalOpen && (
        <SessionModal
          caseId={id!}
          session={null}
          onClose={() => {
            setSessionModalOpen(false);
            loadCaseDetails();
          }}
        />
      )}
    </div>
  );
}
