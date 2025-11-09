import { useState, useEffect } from 'react';
import { AlertCircle, Calendar, DollarSign, X, Clock } from 'lucide-react';
import { feesAPI } from '../services/api';
import { useSelector } from 'react-redux';

const FeeAlert = () => {
  const { user, role } = useSelector(state => state.auth);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAlert, setShowAlert] = useState(true);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      let response;
      if (role === 'ADMIN') {
        response = await feesAPI.getAllAlerts(7); // 7 days ahead
      } else if (role === 'STUDENT') {
        response = await feesAPI.getMyAlerts(7);
      } else {
        setLoading(false);
        return;
      }

      if (response?.data?.success) {
        setAlerts(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching fee alerts:', error);
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const dismissAlert = () => {
    setShowAlert(false);
  };

  if (loading || !showAlert || alerts.length === 0) {
    return null;
  }

  // Count alerts by type
  const overdueCount = alerts.filter(a => a.alertType === 'overdue').length;
  const upcomingCount = alerts.filter(a => a.alertType === 'upcoming_due_date').length;

  // Get the most urgent alerts (overdue first, then upcoming)
  const urgentAlerts = [...alerts].sort((a, b) => {
    if (a.alertType === 'overdue' && b.alertType !== 'overdue') return -1;
    if (a.alertType !== 'overdue' && b.alertType === 'overdue') return 1;
    if (a.alertType === 'overdue' && b.alertType === 'overdue') {
      return new Date(a.dueDate) - new Date(b.dueDate);
    }
    return new Date(a.dueDate) - new Date(b.dueDate);
  }).slice(0, 3); // Show max 3 alerts

  if (urgentAlerts.length === 0) {
    return null;
  }

  return (
    <div className="mb-4 space-y-2">
      {/* Alert Summary Banner */}
      <div className="bg-gradient-to-r from-red-50 to-yellow-50 border border-red-200 rounded-lg p-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <AlertCircle className="w-6 h-6 text-red-600" />
          <div>
            <h3 className="font-semibold text-gray-900">
              {role === 'ADMIN' ? 'Fee Payment Alerts' : 'Upcoming Fee Payment'}
            </h3>
            <p className="text-sm text-gray-600">
              {overdueCount > 0 && `${overdueCount} overdue payment${overdueCount > 1 ? 's' : ''}`}
              {overdueCount > 0 && upcomingCount > 0 && ' • '}
              {upcomingCount > 0 && `${upcomingCount} upcoming payment${upcomingCount > 1 ? 's' : ''}`}
            </p>
          </div>
        </div>
        <button
          onClick={dismissAlert}
          className="text-gray-500 hover:text-gray-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Individual Alerts */}
      {urgentAlerts.map((alert, index) => (
        <div
          key={index}
          className={`rounded-lg p-4 border-l-4 ${
            alert.alertType === 'overdue'
              ? 'bg-red-50 border-red-500'
              : 'bg-yellow-50 border-yellow-500'
          }`}
        >
          <div className="flex items-start space-x-3">
            <div
              className={`flex-shrink-0 ${
                alert.alertType === 'overdue' ? 'text-red-600' : 'text-yellow-600'
              }`}
            >
              {alert.alertType === 'overdue' ? (
                <AlertCircle className="w-6 h-6" />
              ) : (
                <Calendar className="w-6 h-6" />
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <p className="font-semibold text-gray-900">
                  {alert.allocation?.fee?.title || 'Fee Payment'}
                </p>
                {role === 'ADMIN' && alert.student && (
                  <span className="text-xs text-gray-600">
                    {alert.student.user?.name || alert.student.name} • {alert.student.rollNo}
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-700 mb-2">{alert.message}</p>
              <div className="flex items-center space-x-4 text-sm">
                <div className="flex items-center space-x-1">
                  <DollarSign className="w-4 h-4 text-gray-500" />
                  <span className="font-semibold">{formatCurrency(alert.amount)}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <span>Due: {formatDate(alert.dueDate)}</span>
                </div>
                {alert.daysBeforeDue !== undefined && (
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      alert.daysBeforeDue <= 3
                        ? 'bg-red-100 text-red-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}
                  >
                    {alert.daysBeforeDue} days left
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default FeeAlert;



