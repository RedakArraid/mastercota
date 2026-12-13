"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type PageRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body_md: string;
  published: boolean;
  nav_label: string;
  nav_placement: string;
  sort_order: number;
};

type SiteConfigForm = {
  email_support: string;
  email_contact: string;
  phone_whatsapp: string;
};

export default function AdminPagesPage() {
  const [pages, setPages] = useState<PageRow[]>([]);
  const [selected, setSelected] = useState<PageRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [siteConfig, setSiteConfig] = useState<SiteConfigForm>({
    email_support: "",
    email_contact: "",
    phone_whatsapp: "",
  });
  const [savingConfig, setSavingConfig] = useState(false);

  async function load() {
    try {
      const [pagesRes, configRes] = await Promise.all([
        api<{ pages: PageRow[] }>("/api/admin/pages"),
        api<{ config: Partial<SiteConfigForm> | null }>("/api/admin/site-config"),
      ]);
      setPages(pagesRes.pages);
      if (selected) {
        setSelected(pagesRes.pages.find((p) => p.id === selected.id) ?? null);
      }
      if (configRes.config) {
        setSiteConfig({
          email_support: configRes.config.email_support ?? "",
          email_contact: configRes.config.email_contact ?? "",
          phone_whatsapp: configRes.config.phone_whatsapp ?? "",
        });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur");
    }
  }

  async function saveConfig() {
    setSavingConfig(true);
    try {
      await api("/api/admin/site-config", {
        method: "PATCH",
        body: JSON.stringify(siteConfig),
      });
      toast.success("Informations de contact enregistrées");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Échec");
    } finally {
      setSavingConfig(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save() {
    if (!selected) return;
    setSaving(true);
    try {
      const { page } = await api<{ page: PageRow }>(
        `/api/admin/pages/${selected.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            title: selected.title,
            excerpt: selected.excerpt,
            body_md: selected.body_md,
            published: selected.published,
            nav_label: selected.nav_label,
            nav_placement: selected.nav_placement,
            sort_order: selected.sort_order,
          }),
        }
      );
      toast.success("Page enregistrée");
      setSelected(page);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Échec");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Pages CMS</h2>
        <p className="text-sm text-muted-foreground">
          Contenu des pages légales et « Comment ça marche ».
        </p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <div className="space-y-1">
          {pages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelected(p)}
              className={`block w-full rounded-md px-3 py-2 text-left text-sm ${
                selected?.id === p.id
                  ? "bg-zinc-900 text-white"
                  : "hover:bg-zinc-100"
              }`}
            >
              {p.title}
              <span className="mt-0.5 block text-xs opacity-70">/{p.slug}</span>
            </button>
          ))}
        </div>
        {selected ? (
          <Card>
            <CardHeader>
              <CardTitle>{selected.slug}</CardTitle>
              <CardDescription>Markdown supporté dans le corps.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Titre</Label>
                <Input
                  value={selected.title}
                  onChange={(e) =>
                    setSelected({ ...selected, title: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Extrait</Label>
                <Input
                  value={selected.excerpt}
                  onChange={(e) =>
                    setSelected({ ...selected, excerpt: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Corps (Markdown)</Label>
                <Textarea
                  rows={14}
                  value={selected.body_md}
                  onChange={(e) =>
                    setSelected({ ...selected, body_md: e.target.value })
                  }
                />
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  checked={selected.published}
                  onCheckedChange={(published) =>
                    setSelected({ ...selected, published })
                  }
                />
                <Label>Publiée</Label>
              </div>
              <Button onClick={save} disabled={saving}>
                {saving ? "Enregistrement…" : "Enregistrer"}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <p className="text-sm text-muted-foreground">
            Sélectionnez une page à modifier.
          </p>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Contact &amp; support du site</CardTitle>
          <CardDescription>
            Coordonnées affichées sur le site et dans l&apos;espace profil.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Email support</Label>
            <Input
              type="email"
              value={siteConfig.email_support}
              onChange={(e) =>
                setSiteConfig({ ...siteConfig, email_support: e.target.value })
              }
              placeholder="support@mastercota.com"
            />
          </div>
          <div className="space-y-2">
            <Label>Email contact</Label>
            <Input
              type="email"
              value={siteConfig.email_contact}
              onChange={(e) =>
                setSiteConfig({ ...siteConfig, email_contact: e.target.value })
              }
              placeholder="contact@mastercota.com"
            />
          </div>
          <div className="space-y-2">
            <Label>WhatsApp support</Label>
            <Input
              value={siteConfig.phone_whatsapp}
              onChange={(e) =>
                setSiteConfig({ ...siteConfig, phone_whatsapp: e.target.value })
              }
              placeholder="+2250700000000"
            />
          </div>
          <div className="sm:col-span-3">
            <Button onClick={saveConfig} disabled={savingConfig}>
              {savingConfig ? "Enregistrement…" : "Enregistrer les coordonnées"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
