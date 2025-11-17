import { useEffect, useRef } from "react";
import { queryClient } from "@/lib/queryClient";

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/api/ws`;
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("WebSocket connected");
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        console.log("WebSocket message:", message);

        // Invalidate queries based on message type
        switch (message.type) {
          case "company_created":
          case "company_updated":
          case "company_deleted":
            queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
            break;
          case "task_created":
          case "task_updated":
          case "task_deleted":
            queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
            queryClient.invalidateQueries({ queryKey: ["/api/team/tasks"] });
            break;
          case "comment_created":
            if (message.taskId) {
              queryClient.invalidateQueries({ 
                queryKey: ["/api/tasks", message.taskId, "comments"] 
              });
            }
            break;
          case "notification_created":
          case "notification_read":
          case "all_notifications_read":
            queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
            queryClient.invalidateQueries({ queryKey: ["/api/notifications/unread-count"] });
            break;
        }
      } catch (error) {
        console.error("WebSocket message parse error:", error);
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    ws.onclose = () => {
      console.log("WebSocket disconnected");
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, []);

  return wsRef;
}
