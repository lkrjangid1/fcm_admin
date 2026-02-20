# FCM Admin Panel - Frontend

Modern Next.js 14 frontend for the FCM Admin Panel with Tailwind CSS and shadcn/ui components.

## 🎨 Features

- **Next.js 14** with App Router
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **shadcn/ui** components
- **Firebase Authentication** integration
- **React Query** for data fetching and caching
- **Zustand** for state management
- **React Hook Form** with Zod validation
- **Responsive Design** - mobile-first approach

## 📋 Prerequisites

- Node.js 20+
- Backend API running (see `../backend`)
- Firebase project configured

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Setup

Create `.env.local` file:

```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your configuration:

```bash
# API URL
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1

# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
```

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3001](http://localhost:3001) in your browser.

## 📁 Project Structure

```
frontend/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── dashboard/         # Dashboard pages
│   │   │   ├── notifications/ # Notifications management
│   │   │   ├── campaigns/     # Campaigns management
│   │   │   ├── schedules/     # Schedules management
│   │   │   ├── segments/      # Segments management
│   │   │   ├── topics/        # Topics management
│   │   │   ├── analytics/     # Analytics dashboard
│   │   │   ├── users/         # User management
│   │   │   ├── layout.tsx     # Dashboard layout
│   │   │   └── page.tsx       # Dashboard home
│   │   ├── login/             # Login page
│   │   ├── layout.tsx         # Root layout
│   │   ├── page.tsx           # Home page (redirect)
│   │   └── globals.css        # Global styles
│   ├── components/
│   │   ├── ui/                # shadcn/ui components
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── card.tsx
│   │   │   └── ...
│   │   ├── layout/            # Layout components
│   │   │   ├── sidebar.tsx
│   │   │   └── header.tsx
│   │   └── providers.tsx      # App providers
│   ├── lib/
│   │   ├── firebase.ts        # Firebase configuration
│   │   ├── api.ts             # API client
│   │   ├── store.ts           # Zustand store
│   │   └── utils.ts           # Utility functions
│   └── types/                 # TypeScript types
├── public/                    # Static files
├── .env.local.example         # Environment template
├── next.config.js             # Next.js configuration
├── tailwind.config.ts         # Tailwind configuration
├── tsconfig.json              # TypeScript configuration
└── package.json               # Dependencies
```

## 🎯 Pages

### Public Pages

- `/login` - User authentication

### Protected Pages (Dashboard)

- `/dashboard` - Overview with statistics
- `/dashboard/notifications` - Notification templates management
- `/dashboard/campaigns` - Campaign creation and tracking
- `/dashboard/schedules` - Scheduled notifications
- `/dashboard/segments` - User segmentation
- `/dashboard/topics` - FCM topics management
- `/dashboard/analytics` - Performance analytics
- `/dashboard/users` - User and role management

## 🔑 Authentication Flow

1. User enters credentials on login page
2. Firebase Auth validates credentials
3. Frontend receives ID token
4. Token is sent to backend for validation
5. Backend returns user data with role
6. User is redirected to dashboard

## 🎨 UI Components

The project uses **shadcn/ui** components which are built on:

- **Radix UI** - Unstyled, accessible components
- **Tailwind CSS** - Utility-first styling
- **class-variance-authority** - Component variants

### Available Components

- `Button` - Various button styles
- `Input` - Text input fields
- `Card` - Container cards
- `Dialog` - Modal dialogs
- `Select` - Dropdown selects
- `Toast` - Notification toasts
- And more...

## 📊 State Management

### Zustand Store

Used for global auth state:

```typescript
const { user, userData, loading } = useAuthStore()
```

### React Query

Used for server state:

```typescript
const { data, isLoading } = useQuery({
  queryKey: ['campaigns'],
  queryFn: () => api.getCampaigns(),
})
```

## 🔌 API Integration

The API client (`src/lib/api.ts`) provides methods for all backend endpoints:

```typescript
// Notifications
await api.getNotifications()
await api.createNotification(payload)
await api.updateNotification(id, payload)

// Campaigns
await api.getCampaigns()
await api.sendCampaign(id)
await api.cancelCampaign(id)

// And more...
```

## 🎨 Styling

### Tailwind CSS

Utility-first CSS framework. Example:

```jsx
<div className="flex items-center gap-4 p-6 rounded-lg bg-white shadow">
  <Button variant="primary" size="lg">
    Click Me
  </Button>
</div>
```

### Custom Colors

Colors are defined in `tailwind.config.ts` and can be customized:

```typescript
colors: {
  primary: 'hsl(var(--primary))',
  secondary: 'hsl(var(--secondary))',
  // ...
}
```

## 🔧 Development

### Adding New Pages

1. Create page in `src/app/dashboard/[feature]/page.tsx`
2. Add route to sidebar navigation in `src/components/layout/sidebar.tsx`
3. Implement API calls in `src/lib/api.ts`
4. Add React Query hooks as needed

### Adding New Components

```bash
# shadcn/ui components can be added via CLI (if installed)
npx shadcn-ui@latest add [component-name]
```

Or create custom components in `src/components/`.

### Code Style

```bash
# Format code
npm run format

# Lint code
npm run lint
```

## 🏗️ Build for Production

### Local Build

```bash
npm run build
npm start
```

### Docker Build

```bash
docker build \
  --build-arg NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1 \
  --build-arg NEXT_PUBLIC_FIREBASE_API_KEY=your-key \
  # ... other args \
  -t fcm-admin-frontend .

docker run -p 3000:3000 fcm-admin-frontend
```

## 🚀 Deployment

### Vercel (Recommended for Next.js)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

### Docker

See `Dockerfile` and `docker-compose.yml` in root directory.

### Other Platforms

- **Netlify** - Support Next.js out of the box
- **AWS Amplify** - Full-stack deployment
- **Google Cloud Run** - Containerized deployment
- **Azure Static Web Apps** - Serverless hosting

## 🔒 Security

### Environment Variables

- Never commit `.env.local` to git
- Use `.env.local.example` as template
- Rotate Firebase API keys regularly

### API Security

- All API calls include Firebase Auth token
- Token automatically refreshed by Firebase SDK
- Automatic redirect to login on 401 errors

## 📊 Performance

### Optimization Techniques

- **Code Splitting** - Automatic with Next.js App Router
- **Image Optimization** - Next.js Image component
- **React Query Caching** - Reduces API calls
- **Lazy Loading** - Components loaded on demand

### Bundle Analysis

```bash
# Analyze bundle size
npm run build
# Review .next/analyze/ directory
```

## 🧪 Testing

### Unit Tests (To be added)

```bash
npm test
```

### E2E Tests (To be added)

```bash
npm run test:e2e
```

## 🐛 Troubleshooting

### Issue: "Module not found"

**Solution:**
```bash
rm -rf node_modules .next
npm install
```

### Issue: Firebase auth not working

**Solution:**
- Check `.env.local` configuration
- Verify Firebase project settings
- Ensure backend API is running
- Check browser console for errors

### Issue: API calls failing

**Solution:**
- Verify `NEXT_PUBLIC_API_URL` is correct
- Check backend is running and accessible
- Verify CORS is configured on backend
- Check network tab in browser dev tools

### Issue: Build errors

**Solution:**
```bash
# Clear cache and rebuild
rm -rf .next
npm run build
```

## 📚 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [shadcn/ui](https://ui.shadcn.com/)
- [React Query](https://tanstack.com/query/latest)
- [Firebase Auth](https://firebase.google.com/docs/auth)
- [Zustand](https://github.com/pmndrs/zustand)

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## 📝 To-Do

- [ ] Add form validation for all forms
- [ ] Implement notification composer with rich editor
- [ ] Add campaign creation wizard
- [ ] Implement schedule builder UI
- [ ] Add segment rule builder
- [ ] Create analytics charts
- [ ] Add export functionality
- [ ] Implement real-time updates
- [ ] Add dark mode toggle
- [ ] Add unit tests
- [ ] Add E2E tests

## 🙋 Support

For issues or questions:
- Check the main project README
- Review the backend API documentation
- Check Firebase console for auth issues
- Open an issue on GitHub

---

**Built with ❤️ using Next.js and modern web technologies.**
