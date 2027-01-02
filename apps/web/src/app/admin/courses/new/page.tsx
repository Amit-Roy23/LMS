'use client';

import { CoursePriceFields, greyPriceProblem } from '../../../../components/admin/course-price-fields';
import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CourseLevel, CourseStatus } from '@academy/shared';
import { apiClient } from '../../../../lib/api';
import { Card } from '../../../../components/ui/card';
import { Button } from '../../../../components/ui/button';
import { Input, Textarea } from '../../../../components/ui/input';
import { CategoryInput } from '../../../../components/admin/category-input';
import { useToast } from '../../../../providers/toast-provider';
import { ArrowLeft, Save } from 'lucide-react';

const slugify = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

export default function NewCoursePage() {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [grey, setGrey] = useState('');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState<CourseLevel>(CourseLevel.BEGINNER);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(price);
    if (!Number.isFinite(amount) || amount < 0) return toastError('Check the price', 'Enter the price in rupees, for example 4999 (0 for a free course).');
    const greyIssue = greyPriceProblem(price, grey);
    if (greyIssue) return toastError('Check the grey price', greyIssue);
    setBusy(true);
    try {
      // New courses start as drafts: add modules and lessons in the editor, then publish
      const course = await apiClient<{ id: string }>('/admin/courses', {
        method: 'POST',
        body: JSON.stringify({ title: title.trim(), slug: slug || slugify(title), description: description.trim(), price: amount, currency: 'INR', ...(Number(grey) > 0 ? { settings: { listPrice: Number(grey) } } : {}), category: category.trim(), level, status: CourseStatus.DRAFT }),
      });
      success('Course created as a draft', 'Add modules and lessons, then publish it from the editor.');
      router.push(course?.id ? `/admin/courses/${course.id}` : '/admin/courses');
    } catch (err: any) {
      toastError('Course not created', err.message || 'Please try again');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link href="/admin/courses" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-400 hover:text-ink">
          <ArrowLeft className="w-4 h-4" /> Courses
        </Link>
      </div>
      <div>
        <h1 className="text-2xl font-bold text-ink">Create a course</h1>
        <p className="text-sm text-slate-400">The course is saved as a draft (hidden from the website) until you publish it in the course editor.</p>
      </div>

      <Card className="p-6">
        <form onSubmit={submit} className="space-y-4">
          <Input
            label="Course title"
            placeholder="e.g. Professional Graphic & Visual Design"
            value={title}
            maxLength={150}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            required
          />
          <div>
            <Input
              label="Web address (slug)"
              placeholder="professional-graphic-visual-design"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              required
            />
            <p className="mt-1 text-xs text-slate-500">The course page will be at /courses/{slug || 'your-course'}</p>
          </div>
          <Textarea label="Short description" placeholder="What students will learn and build in this course" value={description} rows={4} maxLength={2000} onChange={(e) => setDescription(e.target.value)} required />
          <CoursePriceFields price={price} grey={grey} onPrice={setPrice} onGrey={setGrey} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <CategoryInput value={category} onChange={setCategory} />
            <label className="block">
              <span className="block text-sm font-medium text-ink">Level</span>
              <select value={level} onChange={(e) => setLevel(e.target.value as CourseLevel)} className="mt-1.5 w-full h-11 rounded-xl border border-[#e2e8f0] bg-white px-3 text-sm text-ink">
                <option value={CourseLevel.BEGINNER}>Beginner</option>
                <option value={CourseLevel.INTERMEDIATE}>Intermediate</option>
                <option value={CourseLevel.ADVANCED}>Advanced</option>
              </select>
            </label>
          </div>
          <div className="pt-4 border-t border-[#e2e8f0] flex justify-end">
            <Button type="submit" variant="primary" size="lg" isLoading={busy}>
              <Save className="w-4 h-4" /> Create draft and open the editor
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
