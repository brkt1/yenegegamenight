# Game Analytics Dashboard Setup

## 🚀 Quick Start

The Game Analytics Dashboard is now fully integrated into your admin panel! Here's how to access it:

### 1. **Access the Dashboard**
- Navigate to `/admin/analytics` in your browser
- Or click "Game Analytics" in the admin sidebar
- Or use the "View Full Analytics →" link from the main dashboard

### 2. **What You'll See**

#### **Main Dashboard (`/admin/dashboard`)**
- Quick stats overview (Game Types, Users, Activities)
- Quick action cards for common tasks
- Analytics preview widget with basic metrics

#### **Analytics Dashboard (`/admin/analytics`)**
- **Real-time Metrics**: Active sessions, hourly activity, daily players
- **Game Performance**: Breakdown by game type with visual indicators
- **Active Sessions**: Live monitoring of currently playing users
- **Daily Performance**: Last 7 days of aggregated statistics
- **Recent Activity**: User actions from the last hour
- **Top Users**: Player rankings by activity and score

### 3. **Database Requirements**

Before using the analytics dashboard, ensure you've run the database setup:

```sql
-- Execute this in your Supabase SQL editor
-- File: db/game_session_tracking.sql
```

### 4. **Features Available**

✅ **Real-time Monitoring**: Watch active game sessions as they happen  
✅ **Performance Analytics**: Track scores, durations, and completion rates  
✅ **User Engagement**: Monitor player behavior and preferences  
✅ **Game Type Insights**: Compare performance across different games  
✅ **Historical Data**: View trends and patterns over time  
✅ **Export Ready**: All data is queryable for external analysis  

### 5. **Navigation**

- **Main Dashboard**: `/admin/dashboard` - Overview with quick stats
- **Analytics**: `/admin/analytics` - Full analytics dashboard
- **Game Types**: `/admin/game-types` - Manage game configurations
- **Users**: `/admin/users` - User administration

### 6. **Integration Points**

The analytics system integrates with:
- **Game Components**: Automatically tracks sessions when games start/end
- **User Management**: Links to existing user profiles and permissions
- **Game Types**: Associates analytics with specific game configurations
- **Admin Panel**: Seamlessly integrated into existing admin interface

### 7. **Customization**

You can customize the analytics by:
- Modifying the database views in `db/game_session_tracking.sql`
- Adjusting the dashboard components in `src/Components/admin/GameAnalyticsDashboard.tsx`
- Adding new metrics to the `get_realtime_analytics()` function
- Creating custom reports using the database views

### 8. **Troubleshooting**

If you encounter issues:

1. **Check Database**: Ensure all tables and functions are created
2. **Verify Permissions**: Confirm RLS policies are properly set
3. **Check Console**: Look for any JavaScript errors in browser console
4. **Database Logs**: Check Supabase logs for any SQL errors

### 9. **Next Steps**

1. **Test the Dashboard**: Navigate to `/admin/analytics`
2. **Start Tracking**: Begin game sessions to populate data
3. **Customize Metrics**: Adjust analytics based on your needs
4. **Set Up Alerts**: Configure monitoring for key metrics

---

**Need Help?** Check the `INTEGRATION_GUIDE.md` for detailed technical information about the analytics system architecture and API functions.
