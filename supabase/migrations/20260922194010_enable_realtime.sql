-- Enable Realtime for the submissions table so the frontend can receive status updates
ALTER PUBLICATION supabase_realtime ADD TABLE submissions;
