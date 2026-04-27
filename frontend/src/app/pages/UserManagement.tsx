import { useEffect, useMemo, useState } from 'react';
import { Edit, Loader2, Mail, RefreshCw, Shield, Trash2, UserCheck, Users } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../lib/api';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

interface UserOut {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: 'farmer' | 'manager' | 'admin';
  is_active: boolean;
}

interface UserEditForm {
  id: number;
  full_name: string;
  email: string;
  role: 'farmer' | 'manager' | 'admin';
  is_active: boolean;
}

function roleLabel(role: string) {
  switch (role) {
    case 'admin':
      return 'Quản trị viên';
    case 'manager':
      return 'Quản lý';
    case 'farmer':
      return 'Nông dân';
    default:
      return role;
  }
}

function roleBadgeClass(role: string) {
  switch (role) {
    case 'admin':
      return 'bg-purple-500';
    case 'manager':
      return 'bg-blue-500';
    case 'farmer':
      return 'bg-green-500';
    default:
      return 'bg-gray-500';
  }
}

export function UserManagement() {
  const [users, setUsers] = useState<UserOut[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<UserEditForm | null>(null);
  const [pendingUserId, setPendingUserId] = useState<number | null>(null);

  const loadUsers = async (mode: 'initial' | 'refresh' = 'initial') => {
    if (mode === 'initial') {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const response = await apiClient.get<UserOut[]>('/v1/users');
      setUsers(response);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách người dùng');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const pendingUsers = useMemo(() => users.filter((user) => !user.is_active), [users]);
  const activeUsers = useMemo(() => users.filter((user) => user.is_active), [users]);

  const roleStats = useMemo(
    () => ({
      farmer: users.filter((user) => user.role === 'farmer').length,
      manager: users.filter((user) => user.role === 'manager').length,
      admin: users.filter((user) => user.role === 'admin').length,
    }),
    [users],
  );

  const activateUser = async (userId: number) => {
    setPendingUserId(userId);
    try {
      const response = await apiClient.patch<UserOut>(`/v1/users/${userId}/activate`);
      setUsers((current) => current.map((user) => (user.id === userId ? response : user)));
      toast.success('Tài khoản đã được kích hoạt');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể kích hoạt tài khoản');
    } finally {
      setPendingUserId(null);
    }
  };

  const toggleUserStatus = async (user: UserOut) => {
    setPendingUserId(user.id);
    try {
      const response = await apiClient.patch<UserOut>(
        `/v1/users/${user.id}/${user.is_active ? 'deactivate' : 'activate'}`,
      );
      setUsers((current) => current.map((item) => (item.id === user.id ? response : item)));
      toast.success(user.is_active ? 'Tài khoản đã bị vô hiệu hóa' : 'Tài khoản đã được kích hoạt');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái tài khoản');
    } finally {
      setPendingUserId(null);
    }
  };

  const saveUser = async () => {
    if (!editForm) {
      return;
    }

    setPendingUserId(editForm.id);
    try {
      const response = await apiClient.patch<UserOut>(`/v1/users/${editForm.id}`, {
        full_name: editForm.full_name,
        email: editForm.email,
        role: editForm.role,
        is_active: editForm.is_active,
      });
      setUsers((current) => current.map((user) => (user.id === response.id ? response : user)));
      setEditForm(null);
      toast.success('Thông tin người dùng đã được cập nhật');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể cập nhật người dùng');
    } finally {
      setPendingUserId(null);
    }
  };

  const deleteUser = async (user: UserOut) => {
    setPendingUserId(user.id);
    try {
      await apiClient.delete(`/v1/users/${user.id}`);
      setUsers((current) => current.filter((item) => item.id !== user.id));
      toast.success(`Đã xóa tài khoản ${user.username}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa tài khoản');
    } finally {
      setPendingUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Quản lý tài khoản</h2>
          <p className="mt-1 text-gray-500">Duyệt tài khoản mới và cập nhật quyền truy cập</p>
        </div>
        <Button variant="outline" onClick={() => void loadUsers('refresh')} disabled={isRefreshing}>
          {isRefreshing ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          Tải lại
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100">
                <Users className="h-6 w-6 text-slate-700" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Tổng người dùng</p>
                <p className="text-2xl font-bold text-gray-900">{users.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100">
                <UserCheck className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Nông dân</p>
                <p className="text-2xl font-bold text-green-600">{roleStats.farmer}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100">
                <Shield className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Quản lý</p>
                <p className="text-2xl font-bold text-blue-600">{roleStats.manager}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100">
                <Shield className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Admin</p>
                <p className="text-2xl font-bold text-purple-600">{roleStats.admin}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-amber-200 bg-amber-50">
        <CardHeader>
          <CardTitle>Cho phép duyệt</CardTitle>
          <CardDescription>
            Tài khoản mới từ đăng ký sẽ nằm ở đây cho đến khi admin kích hoạt
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-10 text-gray-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Đang tải danh sách người dùng...
            </div>
          ) : pendingUsers.length === 0 ? (
            <p className="text-sm text-gray-600">Không có tài khoản nào đang chờ phê duyệt.</p>
          ) : (
            <div className="space-y-3">
              {pendingUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex flex-col gap-3 rounded-lg border bg-white p-4 md:flex-row md:items-center md:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-gray-900">{user.full_name}</p>
                      <Badge className={`${roleBadgeClass(user.role)} text-white`}>
                        {roleLabel(user.role)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-gray-600">
                      @{user.username} · {user.email}
                    </p>
                  </div>
                  <Button
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => void activateUser(user.id)}
                    disabled={pendingUserId === user.id}
                  >
                    {pendingUserId === user.id ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <UserCheck className="mr-2 h-4 w-4" />
                    )}
                    Kich hoat
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tất cả người dùng</CardTitle>
          <CardDescription>Chỉnh sửa thông tin, phân quyền và trạng thái tài khoản</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-gray-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Đang tải danh sách người dùng...
            </div>
          ) : (
            <div className="space-y-4">
              {activeUsers.map((user) => (
                <div key={user.id} className="rounded-lg border p-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-gray-900">{user.full_name}</h3>
                        <Badge className={`${roleBadgeClass(user.role)} text-white`}>
                          {roleLabel(user.role)}
                        </Badge>
                        <Badge variant="outline" className="text-green-700">
                          Đang hoạt động
                        </Badge>
                      </div>
                      <div className="space-y-1 text-sm text-gray-600">
                        <p>@{user.username}</p>
                        <p className="flex items-center gap-2">
                          <Mail className="h-4 w-4" />
                          {user.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        onClick={() =>
                          setEditForm({
                            id: user.id,
                            full_name: user.full_name,
                            email: user.email,
                            role: user.role,
                            is_active: user.is_active,
                          })
                        }
                      >
                        <Edit className="mr-2 h-4 w-4" />
                        Chỉnh sửa
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => void toggleUserStatus(user)}
                        disabled={pendingUserId === user.id}
                      >
                        {pendingUserId === user.id ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : null}
                        Vô hiệu hóa
                      </Button>
                      <Button
                        variant="outline"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => void deleteUser(user)}
                        disabled={pendingUserId === user.id}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Xóa
                      </Button>
                    </div>
                  </div>
                </div>
              ))}

              {activeUsers.length === 0 && (
                <div className="py-10 text-center text-gray-500">
                  Chưa có tài khoản nào đang hoạt động.
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={editForm !== null} onOpenChange={(open) => !open && setEditForm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cập nhật người dùng</DialogTitle>
            <DialogDescription>
              Chỉnh sửa họ tên, email, vai trò và trạng thái kích hoạt
            </DialogDescription>
          </DialogHeader>

          {editForm && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="full-name">Họ và tên</Label>
                <Input
                  id="full-name"
                  value={editForm.full_name}
                  onChange={(event) =>
                    setEditForm((current) =>
                      current ? { ...current, full_name: event.target.value } : current,
                    )
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={editForm.email}
                  onChange={(event) =>
                    setEditForm((current) =>
                      current ? { ...current, email: event.target.value } : current,
                    )
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Vai trò</Label>
                <select
                  id="role"
                  className="w-full rounded-md border border-input bg-background px-3 py-2"
                  value={editForm.role}
                  onChange={(event) =>
                    setEditForm((current) =>
                      current
                        ? {
                            ...current,
                            role: event.target.value as UserEditForm['role'],
                          }
                        : current,
                    )
                  }
                >
                  <option value="farmer">Nông dân</option>
                  <option value="manager">Quản lý</option>
                  <option value="admin">Quản trị viên</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Trạng thái</Label>
                <select
                  id="status"
                  className="w-full rounded-md border border-input bg-background px-3 py-2"
                  value={editForm.is_active ? 'active' : 'inactive'}
                  onChange={(event) =>
                    setEditForm((current) =>
                      current
                        ? {
                            ...current,
                            is_active: event.target.value === 'active',
                          }
                        : current,
                    )
                  }
                >
                  <option value="active">Đang hoạt động</option>
                  <option value="inactive">Vô hiệu hóa</option>
                </select>
              </div>

              <Button onClick={() => void saveUser()} className="w-full bg-green-600 hover:bg-green-700">
                {pendingUserId === editForm.id ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Lưu thay đổi
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
