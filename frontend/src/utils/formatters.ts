export const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString('vi-VN');
};

export const formatDateTime = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('vi-VN');
};
