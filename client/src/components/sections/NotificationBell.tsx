import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  deleteAllInAppNotifications,
  getUnreadNotificationCount,
  listInAppNotifications,
  markAllInAppNotificationsRead,
  markInAppNotificationRead,
  type InAppNotification,
} from '@/api/notifications';
import { Alert, Spinner } from '@/components/ui';
import { useNotificationSocket } from '@/hooks/useNotificationSocket';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { QUERY_KEYS } from '@/utils/constants';

interface NotificationBellProps {
  endpoint: string;
  viewAllPath?: string;
}

const formatDate = (date: string) => new Date(date).toLocaleString();

export default function NotificationBell({ endpoint, viewAllPath }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { toast } = useToast();
  useNotificationSocket();

  const notificationsKey = [...QUERY_KEYS.NOTIFICATIONS, endpoint];
  const unreadCountKey = [...QUERY_KEYS.NOTIFICATIONS, endpoint, 'unread-count'];
  const { data, isLoading, isError, error } = useQuery({
    queryKey: notificationsKey,
    queryFn: () => listInAppNotifications(endpoint),
  });
  const {
    data: unreadCountData,
    isError: isUnreadCountError,
    error: unreadCountError,
  } = useQuery({
    queryKey: unreadCountKey,
    queryFn: () => getUnreadNotificationCount(endpoint),
  });

  const refreshNotifications = () => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS });
  };
  const showMutationError = (title: string, mutationError: unknown) => {
    toast({ title, message: errorMessage(mutationError), variant: 'danger' });
  };

  const readMutation = useMutation({
    mutationFn: (id: string) => markInAppNotificationRead(endpoint, id),
    onSuccess: refreshNotifications,
    onError: (mutationError) => showMutationError('Could not mark notification as read', mutationError),
  });
  const readAllMutation = useMutation({
    mutationFn: () => markAllInAppNotificationsRead(endpoint),
    onSuccess: refreshNotifications,
    onError: (mutationError) => showMutationError('Could not mark notifications as read', mutationError),
  });
  const deleteAllMutation = useMutation({
    mutationFn: () => deleteAllInAppNotifications(endpoint),
    onSuccess: refreshNotifications,
    onError: (mutationError) => showMutationError('Could not delete notifications', mutationError),
  });

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const notifications = data?.items ?? [];
  const unreadCount = unreadCountData?.count ?? 0;
  const isMutating = readMutation.isPending || readAllMutation.isPending || deleteAllMutation.isPending;

  const openNotification = (notification: InAppNotification) => {
    if (!notification.readAt) readMutation.mutate(notification._id);
    setOpen(false);
    if (notification.link) navigate(notification.link);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded text-text-muted hover:bg-surface-muted hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-danger px-1 text-center text-[10px] font-semibold leading-5 text-danger-fg">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          aria-label="Notifications"
          className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-border bg-surface shadow-xl sm:w-96"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div>
              <h2 className="font-semibold text-text">Notifications</h2>
              <p className="text-xs text-text-muted">
                {unreadCount} unread
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={!unreadCount || isMutating}
                onClick={() => readAllMutation.mutate()}
                className="text-xs font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                Mark all read
              </button>
              <button
                type="button"
                disabled={!notifications.length || isMutating}
                onClick={() => {
                  if (window.confirm('Delete all notifications? This cannot be undone.')) {
                    deleteAllMutation.mutate();
                  }
                }}
                className="text-xs font-medium text-danger hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                Delete all
              </button>
            </div>
          </div>

          {isError ? (
            <div className="p-3">
              <Alert variant="danger" title="Could not load notifications">
                {errorMessage(error)}
              </Alert>
            </div>
          ) : isUnreadCountError ? (
            <div className="p-3">
              <Alert variant="danger" title="Could not load unread count">
                {errorMessage(unreadCountError)}
              </Alert>
            </div>
          ) : isLoading ? (
            <div className="flex justify-center p-8"><Spinner /></div>
          ) : notifications.length ? (
            <div className="max-h-[65vh] divide-y divide-border overflow-y-auto">
              {notifications.map((notification) => (
                <div
                  key={notification._id}
                  className={`flex gap-2 p-3 ${notification.readAt ? '' : 'bg-surface-muted'}`}
                >
                  <button
                    type="button"
                    onClick={() => openNotification(notification)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="flex items-start gap-2">
                      {!notification.readAt && (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                      )}
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-text">{notification.title}</span>
                        {notification.message && (
                          <span className="mt-1 block text-xs text-text-muted">{notification.message}</span>
                        )}
                        <span className="mt-1 block text-[11px] text-text-muted">
                          {formatDate(notification.createdAt)}
                        </span>
                      </span>
                    </span>
                  </button>
                  {!notification.readAt && (
                    <button
                      type="button"
                      aria-label={`Mark ${notification.title} as read`}
                      title="Mark as read"
                      disabled={isMutating}
                      onClick={() => readMutation.mutate(notification._id)}
                      className="shrink-0 rounded px-2 text-xs text-primary hover:bg-surface disabled:opacity-50"
                    >
                      Read
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="p-8 text-center text-sm text-text-muted">You are all caught up.</p>
          )}

          {data && data.meta.total > notifications.length && (
            <p className="border-t border-border px-4 py-2 text-center text-xs text-text-muted">
              Showing the latest {notifications.length} of {data.meta.total} notifications.
            </p>
          )}

          {viewAllPath && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate(viewAllPath);
              }}
              className="w-full border-t border-border px-4 py-3 text-center text-sm font-medium text-primary hover:bg-surface-muted"
            >
              View all notifications
            </button>
          )}
        </section>
      )}
    </div>
  );
}
