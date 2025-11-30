export default function Loading() {
  return (
    <div style={{ 
      height: '100vh', 
      width: '100vw', 
      background: '#ddd', 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center',
      cursor: 'wait' 
    }}>
      <div style={{
        background: '#fff',
        border: '1px solid #000',
        padding: '10px 20px',
        boxShadow: '2px 2px 0 #000',
        fontFamily: 'Chicago, Impact, sans-serif'
      }}>
        Starting Up...
      </div>
    </div>
  );
}
