export const formatPrice = (price) => {
    if (price == null) return '0₫';
    return price.toLocaleString('vi-VN') + '₫';
};
