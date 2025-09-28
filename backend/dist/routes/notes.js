"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = require("../utils/prisma");
const validation_1 = require("../middleware/validation");
const auth_1 = require("../middleware/auth");
const types_1 = require("../types");
const router = (0, express_1.Router)();
// Get all notes for authenticated user
router.get('/', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const notes = await prisma_1.prisma.note.findMany({
            where: { userId },
            orderBy: { updatedAt: 'desc' },
        });
        res.json({
            success: true,
            message: 'Notes retrieved successfully',
            data: { notes },
        });
    }
    catch (error) {
        console.error('Get notes error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
});
// Get single note by ID
router.get('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const note = await prisma_1.prisma.note.findFirst({
            where: {
                id,
                userId,
            },
        });
        if (!note) {
            return res.status(404).json({
                success: false,
                message: 'Note not found',
            });
        }
        res.json({
            success: true,
            message: 'Note retrieved successfully',
            data: { note },
        });
    }
    catch (error) {
        console.error('Get note error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
});
// Create new note
router.post('/', auth_1.authenticateToken, (0, validation_1.validate)(types_1.createNoteSchema), async (req, res) => {
    try {
        const { title, content } = req.body;
        const userId = req.user.id;
        const note = await prisma_1.prisma.note.create({
            data: {
                title,
                content,
                userId,
            },
        });
        res.status(201).json({
            success: true,
            message: 'Note created successfully',
            data: { note },
        });
    }
    catch (error) {
        console.error('Create note error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
});
// Update note
router.put('/:id', auth_1.authenticateToken, (0, validation_1.validate)(types_1.updateNoteSchema), async (req, res) => {
    try {
        const { id } = req.params;
        const { title, content } = req.body;
        const userId = req.user.id;
        // Check if note exists and belongs to user
        const existingNote = await prisma_1.prisma.note.findFirst({
            where: {
                id,
                userId,
            },
        });
        if (!existingNote) {
            return res.status(404).json({
                success: false,
                message: 'Note not found',
            });
        }
        const note = await prisma_1.prisma.note.update({
            where: { id },
            data: {
                ...(title && { title }),
                ...(content && { content }),
            },
        });
        res.json({
            success: true,
            message: 'Note updated successfully',
            data: { note },
        });
    }
    catch (error) {
        console.error('Update note error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
});
// Delete note
router.delete('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        // Check if note exists and belongs to user
        const existingNote = await prisma_1.prisma.note.findFirst({
            where: {
                id,
                userId,
            },
        });
        if (!existingNote) {
            return res.status(404).json({
                success: false,
                message: 'Note not found',
            });
        }
        await prisma_1.prisma.note.delete({
            where: { id },
        });
        res.json({
            success: true,
            message: 'Note deleted successfully',
        });
    }
    catch (error) {
        console.error('Delete note error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
});
exports.default = router;
//# sourceMappingURL=notes.js.map