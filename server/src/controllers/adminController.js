import User from '../models/User.js';
import PrepSession from '../models/PrepSession.js';

/**
 * GET /api/admin/overview
 * Restricted to role: "admin". Returns platform metrics and recent sessions.
 */
export async function getAdminOverview(req, res, next) {
  try {
    const [totalUsers, totalSessions, avgResult, recentSessions] =
      await Promise.all([
        User.countDocuments(),
        PrepSession.countDocuments(),
        PrepSession.aggregate([
          {
            $group: {
              _id: null,
              averageMatchScore: { $avg: '$matchScore' },
            },
          },
        ]),
        PrepSession.find()
          .sort({ createdAt: -1 })
          .limit(15)
          .populate('userId', 'name email role')
          .select('jobTitle company matchScore userId createdAt'),
      ]);

    const averageMatchScore =
      avgResult.length > 0 && avgResult[0].averageMatchScore !== null
        ? Math.round(avgResult[0].averageMatchScore)
        : 0;

    return res.status(200).json({
      totalUsers,
      totalSessions,
      averageMatchScore,
      recentSessions,
    });
  } catch (error) {
    next(error);
  }
}
