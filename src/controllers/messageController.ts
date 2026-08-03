import { Request, Response, NextFunction } from 'express';
import * as store from '../services/dataStore.js';
import { broadcast } from '../services/websocketService.js';
import { MessageThread, MessageReply, Department } from '../types/index.js';
import { createError } from '../middleware/errorHandler.js';

export const getThreads = (req: Request, res: Response): void => {
  const { tab } = req.query;
  const dept = req.user?.department;
  let threads = store.messageThreads.filter(
    (t) => t.senderDept === dept || t.recipientDept === dept
  );

  if (tab === 'INBOX') {
    threads = threads.filter((t) => t.recipientDept === dept && !t.isArchived);
  } else if (tab === 'SENT') {
    threads = threads.filter((t) => t.senderDept === dept);
  } else if (tab === 'ARCHIVED') {
    threads = threads.filter((t) => t.isArchived);
  }

  res.json(threads);
};

export const createThread = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { recipientDept, subject, content } = req.body;
    if (!recipientDept || !subject || !content) {
      return next(createError('recipientDept, subject, and content are required', 400));
    }

    const thread: MessageThread = {
      id: store.genId('th'),
      senderDept: req.user!.department,
      senderId: req.user!.userId,
      recipientDept: recipientDept as Department,
      subject,
      content,
      replies: [],
      isArchived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    store.messageThreads.push(thread);

    broadcast('INTER_DEPT_MESSAGE', {
      threadId: thread.id,
      senderDept: thread.senderDept,
      recipientDept: thread.recipientDept,
      subject: thread.subject,
    });

    res.status(201).json(thread);
  } catch (err) {
    next(err);
  }
};

export const replyToThread = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    if (!content) return next(createError('content is required', 400));

    const idx = store.messageThreads.findIndex((t) => t.id === id);
    if (idx === -1) return next(createError('Thread not found', 404));

    const thread = store.messageThreads[idx];
    // Ensure only sender or recipient can reply
    if (thread.senderDept !== req.user?.department && thread.recipientDept !== req.user?.department) {
      res.status(403).json({ error: 'You do not have access to this thread' });
      return;
    }

    const reply: MessageReply = {
      id: store.genId('rpl'),
      senderDept: req.user!.department,
      senderId: req.user!.userId,
      content,
      sentAt: new Date().toISOString(),
    };

    thread.replies.push(reply);
    thread.updatedAt = new Date().toISOString();

    broadcast('INTER_DEPT_MESSAGE', {
      threadId: thread.id,
      senderDept: reply.senderDept,
      recipientDept: thread.senderDept === reply.senderDept ? thread.recipientDept : thread.senderDept,
    });

    res.json(thread);
  } catch (err) {
    next(err);
  }
};

export const archiveThread = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const { id } = req.params;
    const idx = store.messageThreads.findIndex((t) => t.id === id);
    if (idx === -1) return next(createError('Thread not found', 404));

    store.messageThreads[idx].isArchived = true;
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
