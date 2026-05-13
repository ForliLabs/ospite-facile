jest.mock("@/lib/prisma", () => ({
  prisma: {
    notification: {
      updateMany: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      upsert: jest.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";
import { notificationService } from "@/lib/notifications";

describe("notificationService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("scopes markAsRead to the current user", async () => {
    (prisma.notification.updateMany as jest.Mock).mockResolvedValue({ count: 1 });

    const result = await notificationService.markAsRead("user-123", "notif-123");

    expect(result).toBe(true);
    expect(prisma.notification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: "notif-123",
          userId: "user-123",
        }),
      })
    );
  });
});
