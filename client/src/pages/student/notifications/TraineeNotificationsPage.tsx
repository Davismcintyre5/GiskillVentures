import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request } from '@/api/axios';
import { QUERY_KEYS } from '@/utils/constants';
import { errorMessage } from '@/utils/errorMessage';
import { useToast } from '@/hooks/useToast';
import type { ApiResponse, Paginated } from '@/types/common';
import { Badge, Button, Card, EmptyState, Spinner } from '@/components/ui';

type Notification = {
  _id: string;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
};

const listNotifications = async () => {
  const response = await request<ApiResponse<Paginated<Notification>>>({
    url: '/trainee/notifications',
    method: 'GET',
  });
  return response.data;
};

const markNotificationRead = async (id: string) => {
  await request({
    url: `/trainee/notifications/${id}/read`,
    method: 'PATCH',
  });
};

const markAllNotificationsRead = async () => {
  await request({
    url: '/trainee/notifications/read-all',
    method: 'PATCH',
  });
};

export default function TraineeNotificationsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: QUERY_KEYS.NOTIFICATIONS,
    queryFn: listNotifications,
  });

  const refreshNotifications = () => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.NOTIFICATIONS });
  };

  const readMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: refreshNotifications,
    onError: (readError) => {
      toast({
        title: 'Could not mark notification as read',
        message: errorMessage(readError),
        variant: 'danger',
      });
    },
  });

  const readAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: refreshNotifications,
    onError: (readError) => {
      toast({
        title: 'Could not mark notifications as read',
        message: errorMessage(readError),
        variant: 'danger',
      });
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="p-6">
        <p className="text-sm text-danger">{errorMessage(error)}</p>
      </Card>
    );
  }

  const notifications = data?.items ?? [];
  const unreadCount = notifications.filter((notification) => !notification.readAt).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Notifications</h1>
          <p className="mt-1 text-sm text-text-muted">View updates and alerts for your account.</p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            loading={readAllMutation.isPending}
            onClick={() => readAllMutation.mutate()}
          >
            Mark all as read
          </Button>
        )}
      </div>

      <Card className="overflow-hidden">
        {notifications.length === 0 ? (
          <EmptyState title="No notifications" description="You are all caught up." />
        ) : (
          <div className="divide-y divide-border">
            {notifications.map((notification) => (
              <div
                key={notification._id}
                className={`p-5 ${notification.readAt ? '' : 'bg-surface-muted'}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-text">{notification.title}</h2>
                      <Badge variant={notification.readAt ? 'default' : 'info'}>
                        {notification.readAt ? 'Read' : 'Unread'}
                      </Badge>
                    </div>
                    {notification.message && (
                      <p className="mt-1 text-sm text-text-muted">{notification.message}</p>
                    )}
                    <p className="mt-2 text-xs text-text-muted">
                      {new Date(notification.createdAt).toLocaleString()}
                    </p>
                  </div>
                  {!notification.readAt && (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={
                        readMutation.isPending &&
                        readMutation.variables === notification._id
                      }
                      onClick={() => readMutation.mutate(notification._id)}
                    >
                      Mark as read
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
