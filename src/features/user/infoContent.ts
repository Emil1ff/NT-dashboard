import type { InfobarContent } from '@shared/components/ui/Infobar';

export const usersInfoContent: InfobarContent = {
  title: 'Users — Redux Toolkit + nuqs Pattern',
  sections: [
    {
      title: 'Fast Initial Render',
      description:
        'The first result is fetched in a Server Component and hydrates the user slice before the table renders, avoiding a duplicate client request.',
      links: []
    },
    {
      title: 'Central API Layer',
      description:
        'Backend functions and contracts live under src/services/api/user. Request lifecycle, entities, loading, errors, and CRUD workflows live in userSlice.',
      links: [
        {
          title: 'Redux Toolkit Documentation',
          url: 'https://redux-toolkit.js.org/api/createAsyncThunk'
        }
      ]
    },
    {
      title: 'URL State with nuqs',
      description:
        'Pagination, search, sorting, and role filters remain in the URL. Shallow updates avoid unnecessary Server Component round-trips while the user slice loads the requested result.',
      links: [
        {
          title: 'nuqs Documentation',
          url: 'https://nuqs.47ng.com'
        }
      ]
    },
    {
      title: 'Central Redux Workflow',
      description:
        'createAsyncThunk actions call the transport layer while userSlice owns pending, fulfilled, rejected, entity updates, and UI state.',
      links: []
    }
  ]
};
