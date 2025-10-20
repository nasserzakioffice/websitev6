import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Users, Briefcase, Calendar, TrendingUp, Clock } from 'lucide-react';
import { SessionWithCase } from '../types/database';

interface Stats {
  totalClients: number;
  totalCases: number;
  activeCases: number;
  upcomingSessions: number;
}

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats>({
    totalClients: 0,
    totalCases: 0,
    activeCases: 0,
    upcomingSessions: 0,
  });
  const [upcomingSessions, setUpcomingSessions] = useState<SessionWithCase[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  const loadDashboardData = async () => {
    if (!user) return;

    try {
      const [clientsRes, casesRes, activeRes, sessionsRes] = await Promise.all([
        supabase.from('clients').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('cases').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('cases').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'Active'),
        supabase
          .from('sessions')
          .select('*, cases(*, clients(*))')
          .eq('user_id', user.id)
          .gte('scheduled_date', new Date().toISOString())
          .eq('status', 'Scheduled')
          .order('scheduled_date', { ascending: true })
          .limit(5),
      ]);

      setStats({
        totalClients: clientsRes.count || 0,
        totalCases: casesRes.count || 0,
        activeCases: activeRes.count || 0,
        upcomingSessions: sessionsRes.data?.length || 0,
      });

      setUpcomingSessions(sessionsRes.data as SessionWithCase[] || []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { name: 'Total Clients', value: stats.totalClients, icon: Users, color: 'bg-blue-500', link: '/clients' },
    { name: 'Total Cases', value: stats.totalCases, icon: Briefcase, color: 'bg-green-500', link: '/cases' },
    { name: 'Active Cases', value: stats.activeCases, icon: TrendingUp, color: 'bg-orange-500', link: '/cases' },
    { name: 'Upcoming Sessions', value: stats.upcomingSessions, icon: Calendar, color: 'bg-purple-500', link: '/sessions' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-2 text-slate-600">Welcome back! Here's an overview of your practice.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.name}
              to={stat.link}
              className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">{stat.name}</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{stat.value}</p>
                </div>
                <div className={`${stat.color} p-3 rounded-xl`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-900">Upcoming Sessions</h2>
            <Link to="/sessions" className="text-sm font-medium text-slate-600 hover:text-slate-900">
              View all
            </Link>
          </div>

          {upcomingSessions.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600">No upcoming sessions</p>
              <Link
                to="/sessions"
                className="mt-4 inline-block text-sm font-medium text-slate-900 hover:underline"
              >
                Schedule a session
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingSessions.map((session) => (
                <div key={session.id} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="flex-shrink-0 mt-1">
                    <Calendar className="w-5 h-5 text-slate-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{session.title}</p>
                    <p className="text-sm text-slate-600 truncate">{session.cases?.title}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(session.scheduled_date).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-xl font-bold text-slate-900 mb-6">Quick Actions</h2>
          <div className="space-y-3">
            <Link
              to="/clients?new=true"
              className="block w-full text-left px-4 py-3 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all"
            >
              <p className="font-medium text-slate-900">Add New Client</p>
              <p className="text-sm text-slate-600">Create a new client profile</p>
            </Link>
            <Link
              to="/cases?new=true"
              className="block w-full text-left px-4 py-3 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all"
            >
              <p className="font-medium text-slate-900">Open New Case</p>
              <p className="text-sm text-slate-600">Start tracking a new case</p>
            </Link>
            <Link
              to="/sessions?new=true"
              className="block w-full text-left px-4 py-3 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all"
            >
              <p className="font-medium text-slate-900">Schedule Session</p>
              <p className="text-sm text-slate-600">Add an appointment or meeting</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
