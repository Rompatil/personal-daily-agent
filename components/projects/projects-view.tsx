"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, FolderKanban, Edit3, Check, X } from "lucide-react";
import { getStore, addItem, updateItem, removeItem, setStore } from "@/lib/store";

const STORE_KEY = "projects";

export type ProjectStatus = "active" | "paused" | "completed" | "archived";

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  progress: number;
  created_at: string;
  updated_at: string;
}

const STATUS_OPTIONS: ProjectStatus[] = ["active", "paused", "completed", "archived"];

const statusColors: Record<ProjectStatus, string> = {
  active: "bg-green-100 text-green-700",
  paused: "bg-yellow-100 text-yellow-700",
  completed: "bg-blue-100 text-blue-700",
  archived: "bg-gray-100 text-gray-600",
};

const SEED_PROJECTS: Project[] = [
  {
    id: "seed-qlub",
    name: "Qlub",
    description: "Restaurant payments & digital menu platform",
    status: "active",
    progress: 65,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "seed-revelq",
    name: "RevelQ",
    description: "Queue management and customer flow system",
    status: "active",
    progress: 40,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "seed-karak",
    name: "Karak Finder",
    description: "App to discover the best karak chai spots",
    status: "active",
    progress: 20,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export function ProjectsView() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [mounted, setMounted] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<{
    name: string;
    description: string;
    status: ProjectStatus;
    progress: number;
  }>({ name: "", description: "", status: "active", progress: 0 });

  function load() {
    setProjects(getStore<Project>(STORE_KEY));
  }

  useEffect(() => {
    // Seed on first visit
    const existing = getStore<Project>(STORE_KEY);
    if (existing.length === 0) {
      setStore<Project>(STORE_KEY, SEED_PROJECTS);
    }
    load();
    setMounted(true);

    const handler = () => load();
    window.addEventListener("localStorageUpdate", handler);
    return () => window.removeEventListener("localStorageUpdate", handler);
  }, []);

  function createProject() {
    if (!form.name.trim()) return;
    const now = new Date().toISOString();
    const project: Project = {
      id: crypto.randomUUID(),
      name: form.name.trim(),
      description: form.description || null,
      status: form.status,
      progress: form.progress,
      created_at: now,
      updated_at: now,
    };
    setProjects(addItem<Project>(STORE_KEY, project));
    setForm({ name: "", description: "", status: "active", progress: 0 });
    setCreating(false);
  }

  function saveProject(id: string, data: Partial<Project>) {
    setProjects(updateItem<Project>(STORE_KEY, id, { ...data, updated_at: new Date().toISOString() }));
    setEditingId(null);
  }

  function deleteProject(id: string) {
    setProjects(removeItem<Project>(STORE_KEY, id));
  }

  if (!mounted) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <FolderKanban className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-semibold">Projects</h1>
          <span className="text-sm text-muted-foreground">({projects.length})</span>
        </div>
        <Button onClick={() => setCreating(true)} size="sm" className="gap-1.5">
          <Plus className="w-4 h-4" />
          New Project
        </Button>
      </div>

      {creating && (
        <Card className="mb-6 border-primary/30">
          <CardContent className="p-4 space-y-3">
            <Input
              placeholder="Project name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              autoFocus
            />
            <Input
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
            <div className="flex gap-3 items-center flex-wrap">
              <Select
                value={form.status}
                onValueChange={(v) => setForm((f) => ({ ...f, status: v as ProjectStatus }))}
              >
                <SelectTrigger className="w-36 h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s} className="capitalize text-xs">
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <span className="text-xs text-muted-foreground w-16 shrink-0">Progress:</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={form.progress}
                  onChange={(e) => setForm((f) => ({ ...f, progress: Number(e.target.value) }))}
                  className="flex-1"
                />
                <span className="text-xs font-semibold w-8">{form.progress}%</span>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" size="sm" onClick={() => setCreating(false)}>
                <X className="w-4 h-4 mr-1" /> Cancel
              </Button>
              <Button size="sm" onClick={createProject}>
                <Check className="w-4 h-4 mr-1" /> Create
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {projects.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <FolderKanban className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p className="font-medium">No projects yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              editing={editingId === project.id}
              onEdit={() => setEditingId(project.id)}
              onSave={(data) => saveProject(project.id, data)}
              onCancel={() => setEditingId(null)}
              onDelete={() => deleteProject(project.id)}
              statusColors={statusColors}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ProjectCard({
  project,
  editing,
  onEdit,
  onSave,
  onCancel,
  onDelete,
  statusColors,
}: {
  project: Project;
  editing: boolean;
  onEdit: () => void;
  onSave: (data: Partial<Project>) => void;
  onCancel: () => void;
  onDelete: () => void;
  statusColors: Record<ProjectStatus, string>;
}) {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description ?? "");
  const [status, setStatus] = useState<ProjectStatus>(project.status);
  const [progress, setProgress] = useState(project.progress);

  useEffect(() => {
    setName(project.name);
    setDescription(project.description ?? "");
    setStatus(project.status);
    setProgress(project.progress);
  }, [project.name, project.description, project.status, project.progress]);

  if (editing) {
    return (
      <Card className="border-primary/30">
        <CardContent className="p-4 space-y-3">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
          />
          <Select value={status} onValueChange={(v) => setStatus(v as ProjectStatus)}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s} value={s} className="text-xs capitalize">
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="flex-1"
            />
            <span className="text-xs font-semibold w-8">{progress}%</span>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={onCancel}>
              <X className="w-4 h-4" />
            </Button>
            <Button size="sm" onClick={() => onSave({ name, description: description || null, status, progress })}>
              <Check className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="group hover:shadow-md transition-shadow">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base leading-tight">{project.name}</CardTitle>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onEdit}>
              <Edit3 className="w-3 h-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-destructive hover:text-destructive"
              onClick={onDelete}
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        </div>
        <span
          className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full w-fit ${statusColors[project.status]}`}
        >
          {project.status}
        </span>
      </CardHeader>
      <CardContent className="space-y-2">
        {project.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">{project.description}</p>
        )}
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-semibold">{project.progress}%</span>
          </div>
          <Progress value={project.progress} />
        </div>
      </CardContent>
    </Card>
  );
}
