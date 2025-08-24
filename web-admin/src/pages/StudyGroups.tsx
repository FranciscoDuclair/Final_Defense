import React from 'react';
import { MessageSquare, Plus } from 'lucide-react';

const StudyGroups: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Study Groups</h1>
          <p className="text-muted-foreground">Manage study groups and their members</p>
        </div>
        <button className="bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create Group
        </button>
      </div>

      <div className="bg-card p-6 rounded-lg border border-border">
        <div className="text-center py-12">
          <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">Study Groups Management</h3>
          <p className="text-muted-foreground">
            This page will contain the complete study group management interface with:
          </p>
          <ul className="text-sm text-muted-foreground mt-2 space-y-1">
            <li>• Create and manage study groups</li>
            <li>• Member management</li>
            <li>• Chat and messaging</li>
            <li>• File sharing</li>
            <li>• Group analytics</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default StudyGroups;
