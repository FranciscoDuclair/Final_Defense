import React from 'react';
import { Users, Plus, Search, Filter } from 'lucide-react';

const Users: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Users Management</h1>
          <p className="text-muted-foreground">Manage system users and their roles</p>
        </div>
        <button className="bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add User
        </button>
      </div>

      <div className="bg-card p-6 rounded-lg border border-border">
        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search users..."
              className="w-full pl-10 pr-4 py-2 border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <button className="p-2 border border-input rounded-lg hover:bg-muted transition-colors">
            <Filter className="h-4 w-4" />
          </button>
        </div>

        <div className="text-center py-12">
          <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">Users Management</h3>
          <p className="text-muted-foreground">
            This page will contain the complete user management interface with:
          </p>
          <ul className="text-sm text-muted-foreground mt-2 space-y-1">
            <li>• User listing with pagination</li>
            <li>• Create, edit, and delete users</li>
            <li>• Role assignment and permissions</li>
            <li>• User activity monitoring</li>
            <li>• Bulk operations</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Users;
