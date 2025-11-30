'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center', 
      height: '100vh', 
      background: '#ddd',
      fontFamily: 'Geneva, Verdana, sans-serif'
    }}>
      <div style={{ 
        width: '400px', 
        background: '#fff', 
        border: '1px solid #000', 
        boxShadow: '2px 2px 0 #000', 
        display: 'flex', 
        flexDirection: 'column'
      }}>
        <div style={{
          borderBottom: '1px solid #000',
          padding: '2px 5px',
          background: '#fff',
          fontWeight: 'bold',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <span style={{fontFamily: 'Chicago, Impact, sans-serif'}}>System Error</span>
        </div>
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-start' }}>
            <div style={{ fontSize: '32px' }}>💣</div>
            <div>
              <p style={{ margin: '0 0 10px 0', fontWeight: 'bold' }}>Sorry, a system error occurred.</p>
              <p style={{ margin: 0, fontSize: '11px', color: '#666', wordBreak: 'break-all' }}>
                {error.message}
              </p>
            </div>
          </div>
          
          <div style={{ fontSize: '11px', fontStyle: 'italic' }}>
            Hint: If this is a database error, ensure you have run migrations (`yarn db:migrate`) locally pointing to your remote Turso DB, and that `TURSO_DATABASE_URL` is set in Vercel.
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
             <button 
               onClick={() => reset()}
               style={{
                 background: '#fff',
                 border: '1px solid #000',
                 padding: '4px 12px',
                 cursor: 'pointer',
                 boxShadow: '2px 2px 0 #000',
                 fontFamily: 'Geneva, Verdana, sans-serif',
                 fontSize: '11px'
               }}
             >
               Restart
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}
