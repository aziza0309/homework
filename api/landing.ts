import { getSupabaseRows, handleApiError, type ApiRequest, type ApiResponse } from '../serverless/supabase.ts';

interface GroupRow {
  id: number;
  name: string;
  age_range: string;
  capacity: number;
  monthly_fee: number;
  room: string;
  teacher_id: number | null;
  color: string;
  description: string;
}

interface StaffRow {
  id: number;
  full_name: string;
  role: string;
  experience_years: number;
  education: string;
  bio: string;
  group_id: number | null;
  show_on_landing: boolean;
  photo_url: string;
}

interface ChildRow {
  id: number;
  group_id: number | null;
  status: string;
}

interface GalleryRow {
  id: number;
  title: string;
  category: string;
  image_url: string;
  caption: string;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const [groups, staff, children, gallery] = await Promise.all([
      getSupabaseRows<GroupRow>('groups', 'id,name,age_range,capacity,monthly_fee,room,teacher_id,color,description'),
      getSupabaseRows<StaffRow>('staff', 'id,full_name,role,experience_years,education,bio,group_id,show_on_landing,photo_url,status', {
        show_on_landing: 'eq.true',
        status: 'eq.active',
      }),
      getSupabaseRows<ChildRow>('children', 'id,group_id,status'),
      getSupabaseRows<GalleryRow>('gallery_items', 'id,title,category,image_url,caption'),
    ]);

    const activeChildren = children.filter((child) => child.status === 'active');
    const groupNames = new Map(groups.map((group) => [group.id, group.name]));
    const staffById = new Map(staff.map((person) => [person.id, person]));

    return res.status(200).json({
      groups: groups.map((group) => ({
        id: group.id,
        name: group.name,
        ageRange: group.age_range,
        capacity: Number(group.capacity),
        monthlyFee: Number(group.monthly_fee),
        room: group.room,
        teacherId: group.teacher_id,
        teacherName: group.teacher_id ? staffById.get(group.teacher_id)?.full_name ?? null : null,
        color: group.color,
        description: group.description,
        childrenCount: activeChildren.filter((child) => child.group_id === group.id).length,
      })),
      staff: staff.map((person) => ({
        id: person.id,
        fullName: person.full_name,
        role: person.role,
        experienceYears: Number(person.experience_years),
        education: person.education,
        bio: person.bio,
        groupId: person.group_id,
        groupName: person.group_id ? groupNames.get(person.group_id) ?? null : null,
        showOnLanding: Boolean(person.show_on_landing),
        photoUrl: person.photo_url,
      })),
      gallery: gallery.map((item) => ({
        id: item.id,
        title: item.title,
        category: item.category,
        imageUrl: item.image_url,
        caption: item.caption,
      })),
      stats: {
        activeChildrenCount: activeChildren.length,
        groupsCount: groups.length,
        staffCount: staff.length,
      },
    });
  } catch (error) {
    return handleApiError(res, error);
  }
}
