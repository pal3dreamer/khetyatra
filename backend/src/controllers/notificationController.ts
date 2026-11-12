import { Response } from "express";
import {
  getUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getUnreadNotificationCount,
} from "../services/notificationService.js";
import { AuthenticatedRequest, mustUser } from "../middleware/auth.js";
import { parsePaging, pageEnvelope, pagingMeta } from "../services/pagination.js";

export const getNotifications = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = mustUser(req).id;
  const paging = parsePaging(req.query as Record<string, any>);
  const unread = req.query.unread === "1" || req.query.unread === "true";

  const rows = await getUserNotifications(userId, {
    limit: paging.limit,
    offset: paging.offset,
    unread,
  });
  const page = pageEnvelope(rows, paging);
  res.status(200).json({
    success: true,
    count: page.data.length,
    data: page.data,
    ...pagingMeta(paging, page),
  });
};

export const getUnreadCount = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = mustUser(req).id;
  const count = await getUnreadNotificationCount(userId);
  res.status(200).json({ success: true, data: { count } });
};

export const markRead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = mustUser(req).id;
  const idParam = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const updated = await markNotificationRead(Number(idParam), userId);
  res.status(200).json({ success: true, data: updated });
};

export const markAllRead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = mustUser(req).id;
  const result = await markAllNotificationsRead(userId);
  res.status(200).json({ success: true, data: result });
};
