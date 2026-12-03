# 🧪 Complete Testing Guide - Mentovya

## Before Testing: Setup

### 1. Clear Everything
```javascript
// Open browser console (F12) and run:
localStorage.clear();
sessionStorage.clear();
location.reload();
```

### 2. Start Fresh Backend
```bash
cd backend
npm start
```

### 3. Start Fresh Frontend
```bash
cd frontend
npm run dev
```

---

## Test Suite 1: Landing Page Authentication

### Test 1.1: Non-Logged In User
**Steps:**
1. Clear localStorage
2. Go to `http://localhost:5173/`
3. Look at top-right navigation

**Expected Result:**
```
✅ Shows "Sign In" button
✅ Shows "Get Started" button
❌ Should NOT show "Go to Dashboard"
```

### Test 1.2: After Login
**Steps:**
1. Click "Sign In"
2. Login with credentials
3. Go back to `http://localhost:5173/`

**Expected Result:**
```
✅ Shows "Go to Dashboard" button
❌ Should NOT show "Sign In" / "Get Started"
```

### Test 1.3: After Logout
**Steps:**
1. While logged in, click logout
2. Navigate to `http://localhost:5173/`

**Expected Result:**
```
✅ Shows "Sign In" button
✅ Shows "Get Started" button
```

---

## Test Suite 2: AI Chat Privacy

### Test 2.1: User Isolation
**Steps:**
1. Create User A (user1@test.com)
2. Login as User A
3. Send chat: "Hello from User A"
4. Logout
5. Create User B (user2@test.com)
6. Login as User B
7. Go to AI Chat

**Expected Result:**
```
✅ User B sees ONLY welcome message
✅ User B does NOT see User A's chat
✅ localStorage has key: aiChatMessages_<UserB_ID>
```

### Test 2.2: Logout Retains Private History
**Steps:**
1. Login and chat with AI
2. Open DevTools → Application → Local Storage
3. Note the `aiChatMessages_*` key
4. Logout
5. Check localStorage again

**Expected Result:**
```
✅ Chat history remains after logout
✅ Logging in as another student does not show the previous student's history
✅ Clicking "Delete Chat" removes only the current student's history
```

---

## Test Suite 3: Analytics - No Fake Data

### Test 3.1: Brand New User
**Steps:**
1. Create completely new user
2. Login
3. Go to `/dashboard`
4. Go to `/analytics`

**Expected Result - Dashboard:**
```
✅ Total Entries: 0
✅ Average Mood: "No data" or 0/5
✅ Current Streak: "Start today!" or 0 days
✅ Charts show empty states
❌ NO fake data like "30 entries" or "3.9/5"
```

**Expected Result - Analytics Page:**
```
✅ Shows "No mood data yet" message
✅ All stat cards show 0
❌ NO "Showing demo data" banner
❌ NO fake scatter plots or graphs
```

### Test 3.2: After First Entry
**Steps:**
1. Add ONE mood entry (e.g., Happy - 4)
2. Refresh dashboard
3. Check analytics

**Expected Result:**
```
✅ Total Entries: 1
✅ Average Mood: 4.0/5 (real value)
✅ Streak: 1 day
✅ Charts show 1 data point
```

### Test 3.3: After Multiple Entries
**Steps:**
1. Add 5-10 mood entries over different days
2. Check analytics

**Expected Result:**
```
✅ All charts show real data
✅ Proper averages calculated
✅ Trend shows real pattern
```

---

## Test Suite 4: Dashboard Components

### Test 4.1: All Components Load
**Steps:**
1. Login
2. Go to `/dashboard`
3. Scroll through entire page

**Expected Components:**
```
✅ Welcome Hero (with name)
✅ Daily Mood Check-in
✅ AI Companion Promo
✅ Wellness Carousel (Swiper)
✅ Wellness Gallery
✅ Mood Analytics
✅ Wellness Activities
✅ Wellness Resources
✅ Recent Activity
```

### Test 4.2: No Console Errors
**Steps:**
1. Open DevTools → Console
2. Navigate through dashboard

**Expected Result:**
```
✅ No red errors
✅ Maybe warnings (acceptable)
⚠️ Check for missing components
```

---

## Test Suite 5: Protected Routes

### Test 5.1: Access Without Login
**Steps:**
1. Logout completely
2. Try to access `/dashboard` directly

**Expected Result:**
```
✅ Redirects to `/login`
✅ Shows "Please log in" message
```

### Test 5.2: Access After Login
**Steps:**
1. Login
2. Navigate to any protected route

**Expected Result:**
```
✅ Page loads correctly
✅ Sidebar/navigation visible
✅ User data displayed
```

---

## Test Suite 6: Responsive Design

### Test 6.1: Mobile View
**Steps:**
1. Open DevTools (F12)
2. Click device toolbar (Ctrl+Shift+M)
3. Select iPhone or Android device
4. Navigate through app

**Expected Result:**
```
✅ Sidebar collapses to hamburger
✅ Charts are readable
✅ Buttons are tappable
✅ No horizontal scroll
```

### Test 6.2: Tablet View
**Steps:**
1. Set viewport to iPad/tablet
2. Check layout

**Expected Result:**
```
✅ 2-column layouts work
✅ Sidebar responsive
✅ Touch-friendly
```

---

## Common Issues & Solutions

### Issue: Still seeing "Go to Dashboard" when logged out
**Solution:**
```javascript
// Run in console:
localStorage.clear();
location.reload();
```

### Issue: Fake data still showing
**Solution:**
```bash
# Clear backend database test data
# Or create completely new user
```

### Issue: Components not loading
**Solution:**
```bash
# Check if files exist:
dir frontend\src\components\dashboard\

# If missing, they need to be created
```

### Issue: "Module not found" error
**Solution:**
```bash
# Restart dev server:
cd frontend
npm run dev
```

---

## Role-Based Access

- [ ] Students can use student dashboard, mood, AI chat, and assessments.
- [ ] Counselors can manage resources and support requests from the counselor hub.
- [ ] Counselors cannot open student-only pages or use student-only APIs.
- [ ] Students cannot create, edit, or delete counselor resources.

## Dashboard Data

- [ ] A saved mood check-in updates dashboard stats, charts, and recent check-ins.
- [ ] Counselor-added resources appear in the dashboard resource section.
- [ ] Empty or unavailable data is shown as such, without fabricated counts or events.

## In-Person Support Booking

- [ ] Choosing in-person support requires a date and an available time slot.
- [ ] Book a slot as one student, then verify it is unavailable to another student.
- [ ] Submit two concurrent bookings for the same slot and verify only one succeeds.
- [ ] The chosen session date/time is shown in the student request and counselor request.

## Counselor Student Status and Mood Sharing

- [ ] Counselors can view the student directory and each student's active status.
- [ ] Mood status and history remain hidden unless the student enables mood sharing in their profile.
- [ ] Only individual check-ins marked shareable appear in counselor mood history.
- [ ] An accepted Counselor Data Sharing consent is reflected in the profile and counselor dashboard.
- [ ] Existing mood history appears only when the student's older counselor-sharing consent is active.
- [ ] Disable profile sharing and verify previously shared check-ins are no longer visible.
- [ ] Counselors do not see Consent or Privacy in navigation and cannot open those pages directly.

## Success Criteria

All tests should pass:
- [ ] Landing page shows correct buttons
- [ ] AI chats are user-specific
- [ ] No fake analytics data
- [ ] All dashboard components load
- [ ] Protected routes work
- [ ] Responsive on all devices
- [ ] No console errors
- [ ] Logout clears authentication while preserving private AI chat history

---

## Browser Testing Matrix

Test on:
- [ ] Chrome/Edge (Chromium)
- [ ] Firefox
- [ ] Safari (if on Mac)
- [ ] Mobile browsers

---

**Last Updated**: December 3, 2026
**Status**: Ready for Testing
