"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Trash2, BookOpen, Edit3, Check, X } from "lucide-react";
import { format } from "date-fns";
import { getStore, addItem, updateItem, removeItem } from "@/lib/store";

const STORE_KEY = "notes";

export interface Note {
  id: string;
  title: string;
  content: string;
  date: string;
  created_at: string;
  updated_at: string;
}

export function NotesView() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [mounted, setMounted] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", content: "" });

  function load() {
    setNotes(getStore<Note>(STORE_KEY));
  }

  useEffect(() => {
    load();
    setMounted(true);
    const handler = () => load();
    window.addEventListener("localStorageUpdate", handler);
    return () => window.removeEventListener("localStorageUpdate", handler);
  }, []);

  function createNote() {
    if (!form.content.trim()) return;
    const now = new Date().toISOString();
    const note: Note = {
      id: crypto.randomUUID(),
      title: form.title || format(new Date(), "MMMM d, yyyy"),
      content: form.content,
      date: now.split("T")[0],
      created_at: now,
      updated_at: now,
    };
    setNotes(addItem<Note>(STORE_KEY, note));
    setForm({ title: "", content: "" });
    setCreating(false);
  }

  function saveNote(id: string, data: { title: string; content: string }) {
    setNotes(updateItem<Note>(STORE_KEY, id, { ...data, updated_at: new Date().toISOString() }));
    setEditingId(null);
  }

  function deleteNote(id: string) {
    setNotes(removeItem<Note>(STORE_KEY, id));
  }

  if (!mounted) return null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-semibold">Notes</h1>
          <span className="text-sm text-muted-foreground">({notes.length})</span>
        </div>
        <Button onClick={() => setCreating(true)} size="sm" className="gap-1.5">
          <Plus className="w-4 h-4" />
          New Note
        </Button>
      </div>

      {creating && (
        <Card className="mb-4 border-primary/30 shadow-sm">
          <CardContent className="p-4 space-y-3">
            <Input
              placeholder="Title (optional)"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
            <Textarea
              placeholder="What's on your mind..."
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              rows={4}
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setCreating(false); setForm({ title: "", content: "" }); }}
              >
                <X className="w-4 h-4 mr-1" /> Cancel
              </Button>
              <Button size="sm" onClick={createNote}>
                <Check className="w-4 h-4 mr-1" /> Save
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {notes.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p className="font-medium">No notes yet</p>
          <p className="text-sm mt-1">Start journaling your day</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              editing={editingId === note.id}
              onEdit={() => setEditingId(note.id)}
              onSave={(data) => saveNote(note.id, data)}
              onCancel={() => setEditingId(null)}
              onDelete={() => deleteNote(note.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function NoteCard({
  note,
  editing,
  onEdit,
  onSave,
  onCancel,
  onDelete,
}: {
  note: Note;
  editing: boolean;
  onEdit: () => void;
  onSave: (data: { title: string; content: string }) => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);

  // Keep local state in sync if note changes from external update (AI action)
  useEffect(() => {
    setTitle(note.title);
    setContent(note.content);
  }, [note.title, note.content]);

  if (editing) {
    return (
      <Card className="border-primary/30">
        <CardContent className="p-4 space-y-3">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={5}
            autoFocus
          />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={onCancel}>
              <X className="w-4 h-4 mr-1" /> Cancel
            </Button>
            <Button size="sm" onClick={() => onSave({ title, content })}>
              <Check className="w-4 h-4 mr-1" /> Save
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="group hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <p className="font-medium text-sm truncate">{note.title || "Untitled"}</p>
              <span className="text-xs text-muted-foreground shrink-0">
                {note.date}
              </span>
            </div>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-4">
              {note.content}
            </p>
          </div>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onEdit}>
              <Edit3 className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={onDelete}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
