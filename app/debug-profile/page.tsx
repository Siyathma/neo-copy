"use client";

import { useState, useEffect } from 'react';
import { useUser } from '@/context/UserContext';

export default function DebugProfilePage() {
  const { userData } = useUser();
  const [debugData, setDebugData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDebugData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/debug-profile', {
        headers: {
          'Authorization': 'Bearer ' + (typeof window !== 'undefined' ? localStorage.getItem('supabase.auth.token') : ''),
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      setDebugData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDebugData();
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Profile Debug Information</h1>
        
        <div className="grid gap-6">
          {/* UserContext Data */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">UserContext Data</h2>
            <pre className="bg-gray-100 p-4 rounded overflow-auto">
              {JSON.stringify(userData, null, 2)}
            </pre>
          </div>

          {/* Database Data */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Database Data</h2>
            <button
              onClick={fetchDebugData}
              disabled={loading}
              className="mb-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Refresh Database Data'}
            </button>
            
            {error && (
              <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
                Error: {error}
              </div>
            )}
            
            <pre className="bg-gray-100 p-4 rounded overflow-auto">
              {JSON.stringify(debugData, null, 2)}
            </pre>
          </div>

          {/* localStorage Data */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">localStorage Data</h2>
            <pre className="bg-gray-100 p-4 rounded overflow-auto">
              {JSON.stringify({
                name: typeof window !== 'undefined' ? localStorage.getItem('name') : null,
                avatar: typeof window !== 'undefined' ? localStorage.getItem('avatar') : null,
                email: typeof window !== 'undefined' ? localStorage.getItem('email') : null,
                userData: typeof window !== 'undefined' ? localStorage.getItem('userData') : null,
              }, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
