import React from 'react';
import { Bell, Plus } from 'lucide-react';

const Notifications: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Notifications</h1>
          <p className="text-muted-foreground">Manage and send notifications to users</p>
        </div>
        <button className="bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Send Notification
        </button>
      </div>

      <div className="bg-card p-6 rounded-lg border border-border">
        <div className="text-center py-12">
          <Bell className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">Notifications Management</h3>
          <p className="text-muted-foreground">
            This page will contain the complete notification management interface with:
          </p>
          <ul className="text-sm text-muted-foreground mt-2 space-y-1">
            <li>• Create and send notifications</li>
            <li>• File and media attachments</li>
            <li>• Target specific roles or users</li>
            <li>• Scheduled notifications</li>
            <li>• Delivery status tracking</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Notifications;
