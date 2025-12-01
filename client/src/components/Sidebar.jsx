import { useNavigate, useLocation } from 'react-router-dom';

export default function Sidebar({ isOpen, toggle }) {
    const navigate = useNavigate();
    const location = useLocation();

    const menuItems = [
        { label: 'Profile', path: '/profile' },
        { label: 'Live', path: '/local' }, // Renamed from Live (Local)
        { label: 'Online Room', path: '/lobby' },
    ];

    const handleLogout = () => {
        localStorage.removeItem('token');
        window.location.href = '/';
    };

    return (
        <div
            style={{
                width: isOpen ? '250px' : '0',
                transition: 'width 0.3s',
                overflow: 'hidden',
                height: '100vh',
                backgroundColor: 'var(--bg-secondary)',
                position: 'fixed',
                left: 0,
                top: 0,
                zIndex: 100,
                display: 'flex',
                flexDirection: 'column',
                borderRight: '1px solid #334155'
            }}
        >
            <div style={{ padding: '1.5rem', borderBottom: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontWeight: 'bold', color: 'var(--accent)' }}>Menu</h2>
                <button onClick={toggle} style={{ background: 'none', border: 'none', color: 'white', fontSize: '1.5rem' }}>&times;</button>
            </div>

            <div style={{ flex: 1, padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {menuItems.map((item) => (
                    <button
                        key={item.path}
                        onClick={() => {
                            navigate(item.path);
                            if (window.innerWidth < 768) toggle(); // Auto close on mobile
                        }}
                        style={{
                            background: location.pathname === item.path ? 'var(--accent)' : 'transparent',
                            border: 'none',
                            color: 'white',
                            padding: '1rem',
                            textAlign: 'left',
                            borderRadius: '0.5rem',
                            fontWeight: location.pathname === item.path ? 'bold' : 'normal'
                        }}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            <div style={{ padding: '1rem' }}>
                <button
                    onClick={handleLogout}
                    className="btn"
                    style={{ width: '100%', backgroundColor: 'var(--danger)' }}
                >
                    Logout
                </button>
            </div>
        </div>
    );
}
