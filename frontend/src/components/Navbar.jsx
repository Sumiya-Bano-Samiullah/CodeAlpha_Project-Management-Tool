import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const Navbar = () => {
  const { user, logout, socket } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/comments/notifications');
      setNotifications(res.data);
    } catch (err) {
      console.error('Error fetching notifications', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [user]);

  useEffect(() => {
    if (socket) {
      socket.on('newNotification', () => {
        fetchNotifications();
      });

      return () => socket.off('newNotification');
    }
  }, [socket]);

  const handleOpenNotifs = async () => {
    setShowDropdown(!showDropdown);
    if (!showDropdown && unreadCount > 0) {
      try {
        await api.put('/comments/notifications/read');
        setNotifications((prev) =>
          prev.map((n) => ({ ...n, notification_is_read: 1 }))
        );
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const unreadCount = notifications.filter((n) => !n.notification_is_read).length;

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        TaskFlow Board
      </Link>

      {user && (
        <div className="navbar-right">
          <span>Hi, {user.user_name}</span>

          <button className="notif-btn" onClick={handleOpenNotifs}>
            Notifications
            {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
          </button>

          {showDropdown && (
            <div className="notif-dropdown">
              <h4 style={{ marginBottom: '8px', fontSize: '14px' }}>Notifications</h4>
              {notifications.length === 0 ? (
                <p style={{ fontSize: '13px', color: '#666' }}>No notifications yet</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.notification_id}
                    className={`notif-item ${!n.notification_is_read ? 'unread' : ''}`}
                  >
                    {n.notification_message}
                  </div>
                ))
              )}
            </div>
          )}

          <button className="btn btn-danger" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
