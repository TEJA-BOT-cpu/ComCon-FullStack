import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UpcomingDriveCalendar } from "../UpcomingDriveCalendar";
import { NotificationInbox } from "../NotificationInbox";
import { NotificationBell } from "../NotificationBell";
import NotificationsPage from "@/app/notifications/page";
import { campusToday, monthBounds } from "@/lib/driveDates";
import { useAuth } from "@/hooks/useAuth";
import * as api from "@/services/driveScheduleApi";
import type { DriveNotifications, UpcomingDrives } from "@/types/driveSchedule";

vi.mock("@/hooks/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("@/services/driveScheduleApi", () => ({
  fetchUpcomingDrives: vi.fn(), fetchNotifications: vi.fn(), markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(), fetchUnreadCount: vi.fn(),
  NOTIFICATION_CHANGE_EVENT: "comcon:notifications-changed",
}));

const calendar: UpcomingDrives = {
  today: "2027-01-10", from: "2027-01-01", to: "2027-01-31", selectedDate: null,
  days: [{date:"2027-01-12",count:2}], page: 0, size: 12, totalElements: 2, totalPages: 1,
  items: [
    {id:5,companyId:7,companyName:"Acme Engineering",industry:"Software",headquarters:"Hyderabad",title:"Campus hiring",placementYear:2027,driveDate:"2027-01-12",roleCount:2},
    {id:6,companyId:8,companyName:"Example Tech",industry:"IT",headquarters:"Pune",title:"Internship drive",placementYear:2027,driveDate:"2027-01-12",roleCount:1},
  ],
};
const feed: DriveNotifications = {
  unreadCount: 2,page:0,size:12,totalElements:2,totalPages:1,
  items: [
    {id:1,companyId:7,companyName:"Acme Engineering",driveId:5,eventType:"RESCHEDULED",driveTitle:"Campus hiring",placementYear:2027,driveDate:"2027-01-12",previousDriveDate:"2027-01-11",createdAt:"2027-01-10T12:00:00Z",read:false},
    {id:2,companyId:7,companyName:"Acme Engineering",driveId:null,eventType:"CANCELLED",driveTitle:"Old campus hiring",placementYear:2027,driveDate:"2027-01-14",previousDriveDate:null,createdAt:"2027-01-10T12:01:00Z",read:false},
  ],
};

describe("Upcoming placement calendar and in-app notices", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(api.fetchUpcomingDrives).mockResolvedValue(calendar);
    vi.mocked(api.fetchNotifications).mockResolvedValue(feed);
    vi.mocked(api.markNotificationRead).mockResolvedValue(undefined);
    vi.mocked(api.markAllNotificationsRead).mockResolvedValue(undefined);
    vi.mocked(api.fetchUnreadCount).mockResolvedValue({unreadCount:2});
    vi.mocked(useAuth).mockReturnValue({user:null,loading:false,error:null,refreshUser:vi.fn(),logout:vi.fn()});
  });
  afterEach(cleanup);

  it("uses India date boundaries, including leap years", () => {
    expect(campusToday(new Date("2027-01-09T20:00:00Z"))).toBe("2027-01-10");
    expect(monthBounds("2028-02").to).toBe("2028-02-29");
  });

  it("shows chronological upcoming days, disables past dates and filters agenda without losing month counts", async () => {
    render(<UpcomingDriveCalendar initialToday="2027-01-10"/>);
    expect(await screen.findByText("Campus hiring")).toBeInTheDocument();
    expect(screen.getByRole("button",{name:"9 January 2027, 0 drives"})).toBeDisabled();
    const selected = screen.getByRole("button",{name:"12 January 2027, 2 drives"});
    expect(selected).toBeEnabled();
    fireEvent.click(selected);
    await waitFor(()=>expect(api.fetchUpcomingDrives).toHaveBeenCalledWith("2027-01-01","2027-01-31","2027-01-12",0));
    expect(screen.getByRole("button",{name:"12 January 2027, 2 drives"})).toHaveAttribute("aria-pressed","true");
    expect(screen.getAllByRole("link",{name:"View placement details"})[0]).toHaveAttribute("href","/companies/7?tab=placements#drive-5");
    fireEvent.click(screen.getByRole("button",{name:"Next month"}));
    await waitFor(()=>expect(api.fetchUpcomingDrives).toHaveBeenCalledWith("2027-02-01","2027-02-28","",0));
  });

  it("does not load private notifications before sign-in", () => {
    render(<NotificationsPage/>);
    expect(screen.getByRole("heading",{name:"Sign in to view notifications"})).toBeInTheDocument();
    expect(api.fetchNotifications).not.toHaveBeenCalled();
  });

  it("shows old and changed dates, safe cancelled links and updates read state after server confirmation", async () => {
    vi.mocked(api.fetchNotifications).mockResolvedValueOnce(feed).mockResolvedValue({...feed,unreadCount:1,items:[{...feed.items[0],read:true},feed.items[1]]});
    render(<NotificationInbox/>);
    expect(await screen.findByText("11 January 2027 → 12 January 2027")).toBeInTheDocument();
    expect(screen.getByText("No longer upcoming")).toBeInTheDocument();
    expect(screen.getByRole("link",{name:"View company"})).toHaveAttribute("href","/companies/7");
    fireEvent.click(screen.getAllByRole("button",{name:"Mark read"})[0]);
    await waitFor(()=>expect(api.markNotificationRead).toHaveBeenCalledWith(1));
    await waitFor(()=>expect(screen.getAllByRole("button",{name:"Mark read"})).toHaveLength(1));
    fireEvent.click(screen.getByRole("button",{name:"Mark all read"}));
    await waitFor(()=>expect(api.markAllNotificationsRead).toHaveBeenCalledTimes(1));
  });

  it("requests unread notifications separately and retains errors instead of pretending a write succeeded", async () => {
    vi.mocked(api.markNotificationRead).mockRejectedValueOnce(new Error("Session expired"));
    render(<NotificationInbox/>);
    fireEvent.click((await screen.findAllByRole("button",{name:"Mark read"}))[0]);
    expect(await screen.findByRole("alert")).toHaveTextContent("Session expired");
    expect(screen.getAllByRole("button",{name:"Mark read"})).toHaveLength(2);
    fireEvent.click(screen.getByRole("button",{name:"Unread (2)"}));
    await waitFor(()=>expect(api.fetchNotifications).toHaveBeenCalledWith(true,0));
  });

  it("refreshes the navbar badge when a confirmed notification state changes", async () => {
    vi.mocked(api.fetchUnreadCount).mockResolvedValueOnce({unreadCount:2}).mockResolvedValue({unreadCount:0});
    render(<NotificationBell/>);
    expect(await screen.findByRole("link",{name:"Notifications, 2 unread"})).toHaveAttribute("href","/notifications");
    window.dispatchEvent(new Event(api.NOTIFICATION_CHANGE_EVENT));
    expect(await screen.findByRole("link",{name:"Notifications, 0 unread"})).toBeInTheDocument();
  });
});
