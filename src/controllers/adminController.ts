import { Request, Response, NextFunction } from 'express';
import { getAllUsers, findUser, saveUser, deleteUserDb, auditLogs, genId } from '../services/dataStore.js';
import { broadcast } from '../services/websocketService.js';
import { createError } from '../middleware/errorHandler.js';
import { Department } from '../types/index.js';

export const getUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userList = await getAllUsers();
    res.json({ users: userList });
  } catch (err) {
    next(err);
  }
};

export const createUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id, name, role, department, initials, pin, status } = req.body;

    if (!id || !name || !role || !department || !pin) {
      return next(createError('id, name, role, department and pin are required', 400));
    }

    const existing = await findUser(id);
    if (existing) {
      return next(createError(`Employee ID ${id} already exists`, 409));
    }

    const newUser = await saveUser({
      id: id.trim().toUpperCase(),
      name: name.trim(),
      role: role.trim(),
      department: department as Department,
      initials: initials ? initials.trim().toUpperCase() : name.slice(0, 2).toUpperCase(),
      pin: pin.trim(),
      status: status || 'ACTIVE',
    });

    auditLogs.unshift({
      id: genId('log'),
      category: 'ADMIN',
      level: 'INFO',
      action: 'USER_CREATED',
      actor: req.user?.userId || 'ADMIN',
      department: req.user?.department || 'ADMIN',
      details: `Created staff ${newUser.name} (${newUser.id}) in ${newUser.department}`,
      timestamp: new Date().toISOString(),
    });

    const allUsers = await getAllUsers();
    broadcast('STAFF_UPDATED', { users: allUsers });

    res.status(201).json({ user: newUser });
  } catch (err) {
    next(err);
  }
};

export const updateUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { name, role, department, initials, pin, status } = req.body;

    const existing = await findUser(id);
    if (!existing) {
      return next(createError(`Employee ID ${id} not found`, 404));
    }

    const updatedUser = await saveUser({
      ...existing,
      name: name !== undefined ? name.trim() : existing.name,
      role: role !== undefined ? role.trim() : existing.role,
      department: department !== undefined ? (department as Department) : existing.department,
      initials: initials !== undefined ? initials.trim().toUpperCase() : existing.initials,
      pin: pin && pin.trim() ? pin.trim() : existing.pin,
      status: status !== undefined ? status : existing.status,
    });

    auditLogs.unshift({
      id: genId('log'),
      category: 'ADMIN',
      level: 'INFO',
      action: 'USER_UPDATED',
      actor: req.user?.userId || 'ADMIN',
      department: req.user?.department || 'ADMIN',
      details: `Updated staff ${updatedUser.name} (${updatedUser.id}) status: ${updatedUser.status}`,
      timestamp: new Date().toISOString(),
    });

    const allUsers = await getAllUsers();
    broadcast('STAFF_UPDATED', { users: allUsers });

    res.json({ user: updatedUser });
  } catch (err) {
    next(err);
  }
};

export const deleteUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;

    const existing = await findUser(id);
    if (!existing) {
      return next(createError(`Employee ID ${id} not found`, 404));
    }

    await deleteUserDb(id);

    auditLogs.unshift({
      id: genId('log'),
      category: 'ADMIN',
      level: 'WARNING',
      action: 'USER_DELETED',
      actor: req.user?.userId || 'ADMIN',
      department: req.user?.department || 'ADMIN',
      details: `Removed staff ${existing.name} (${existing.id})`,
      timestamp: new Date().toISOString(),
    });

    const allUsers = await getAllUsers();
    broadcast('STAFF_UPDATED', { users: allUsers });

    res.json({ message: `Staff member ${id} deleted successfully` });
  } catch (err) {
    next(err);
  }
};
