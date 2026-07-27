import { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { getOverview, getEmailStats } from '../services/api';

const DashboardContext = createContext(null);

const initialState = {
  stats: { total: 0, pending: 0, running: 0, completed: 0, failed: 0 },
  queueDepth: { pending: 0, processing: 0, sent: 0, dead_letter: 0, stuck_processing: 0 },
  workflows: [],
  loading: true,
  error: null,
};

function reducer(state, action) {
  switch (action.type) {
    case 'FETCH_START':
      return { ...state, loading: state.workflows.length === 0 };
    case 'FETCH_SUCCESS':
      return {
        ...state,
        stats: action.payload.stats,
        workflows: action.payload.workflows,
        loading: false,
        error: null,
      };
    case 'QUEUE_SUCCESS':
      return { ...state, queueDepth: action.payload };
    case 'FETCH_ERROR':
      return { ...state, loading: false, error: action.payload };
    default:
      return state;
  }
}

export function DashboardProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const fetchData = useCallback(async () => {
    dispatch({ type: 'FETCH_START' });
    try {
      const [overview, queue] = await Promise.all([
        getOverview(),
        getEmailStats().catch(() => null),
      ]);
      dispatch({ type: 'FETCH_SUCCESS', payload: overview });
      if (queue) {
        dispatch({ type: 'QUEUE_SUCCESS', payload: queue });
      }
    } catch (err) {
      dispatch({ type: 'FETCH_ERROR', payload: err.message });
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const value = { ...state, refresh: fetchData };

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used inside DashboardProvider');
  return ctx;
}
