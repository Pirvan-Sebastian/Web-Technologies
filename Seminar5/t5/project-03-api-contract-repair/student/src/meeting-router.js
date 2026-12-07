import { Router } from "express";

export function createMeetingRouter({ store }) {
  const router = Router();

  router.get("/", (request, response) => {
    const { sort = "title", order = "asc" } = request.query;

    if (sort !== "title" || (order !== "asc" && order !== "desc")) {
      return response.status(400).json({
        error: {
          code: "invalid_sort",
          message: "Use sort=title and order=asc or desc",
        },
      });
    }

    const meetings = [...store.list()];
    const direction = order === "asc" ? 1 : -1;

    meetings.sort(
      (a, b) =>
        direction * (a.title < b.title ? -1 : a.title > b.title ? 1 : 0),
    );

    return response.json({ data: meetings });
  });

  router.get("/:meetingId", (request, response) => {
    const meeting = store.find(request.params.meetingId);

    if (!meeting) {
      return response.status(404).json({
        error: {
          code: "meeting_not_found",
          message: "Meeting not found",
        },
      });
    }

    return response.json({ data: meeting });
  });

  router.post("/:meetingId/accept", (request, response) => {
    const meeting = store.find(request.params.meetingId);

    if (!meeting) {
      return response.status(404).json({
        error: {
          code: "meeting_not_found",
          message: "Meeting not found",
        },
      });
    }

    if (meeting.accepted) {
      return response.status(409).json({
        error: {
          code: "already_accepted",
          message: "Invitation already accepted",
        },
      });
    }

    return response.json({ data: store.accept(meeting.id) });
  });

  ////test

  router.post("/addMeeting", (request, response) => {
  const card = {
    id: "m8",
    title: "Alpha review2",
    accepted: false,
  };

  const addedMeeting = store.add(card);
  return response.status(201).json({ data: addedMeeting });
});

  return router;
}
