import { createContext, useContext, useReducer, useEffect, useCallback, useState } from 'react';
import { getWorkflowDetail } from '../services/api';

const WorkflowContext = createContext(null);

const initialState = {
  workflow: null,
  steps: [],
  loading: true,
  error: null,
};

function reducer(state, action) {
  switch (action.type) {
    case 'FETCH_START':
      return { ...state, loading: state.workflow === null };
    case 'FETCH_SUCCESS':
      return {
        ...state,
        workflow: {
          id: action.payload.id,
          name: action.payload.name,
          status: action.payload.status,
          created_at: action.payload.created_at,
          updated_at: action.payload.updated_at,
        },
        steps: action.payload.steps,
        loading: false,
        error: null,
      };
    case 'FETCH_ERROR':
      return { ...state, loading: false, error: action.payload };
    default:
      return state;
  }
}

export function WorkflowProvider({ workflowId, children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [selectedStep, setSelectedStep] = useState(null);

  const fetchData = useCallback(async () => {
    if (!workflowId) return;
    dispatch({ type: 'FETCH_START' });
    try {
      const data = await getWorkflowDetail(workflowId);
      dispatch({ type: 'FETCH_SUCCESS', payload: data });
    } catch (err) {
      dispatch({ type: 'FETCH_ERROR', payload: err.message });
    }
  }, [workflowId]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const selectStep = useCallback((stepKey) => {
    const step = state.steps.find((s) => s.step_key === stepKey) || null;
    setSelectedStep(step);
  }, [state.steps]);

  const clearSelection = useCallback(() => setSelectedStep(null), []);

  const value = {
    ...state,
    selectedStep,
    selectStep,
    clearSelection,
    refresh: fetchData,
  };

  return (
    <WorkflowContext.Provider value={value}>
      {children}
    </WorkflowContext.Provider>
  );
}

export function useWorkflow() {
  const ctx = useContext(WorkflowContext);
  if (!ctx) throw new Error('useWorkflow must be used inside WorkflowProvider');
  return ctx;
}
