import Category from '../models/Category.js';
import Item from '../models/Item.js';
import AuditLog from '../models/AuditLog.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fail = (res, message, status = 400) => res.status(status).json({ success: false, message });

export const bulkCreateItems = async (req, res, next) => {
  const rows = req.body?.items;
  if (!Array.isArray(rows) || rows.length === 0) return fail(res, 'Provide at least one catalog item row.');
  if (rows.length > 100) return fail(res, 'Bulk item upload is limited to 100 items per batch.');

  try {
    const categories = await Category.find({ isActive: true }).select('_id name').lean();
    const categoryByName = new Map(categories.map((category) => [category.name.trim().toLowerCase(), category]));
    const seenCodes = new Map();
    const normalizedRows = rows.map((row, index) => {
      const name = typeof row?.name === 'string' ? row.name.trim() : '';
      const code = typeof row?.code === 'string' ? row.code.trim().toUpperCase() : '';
      const categoryName = typeof row?.category === 'string' ? row.category.trim() : '';
      const unit = typeof row?.unit === 'string' ? row.unit.trim() : '';
      const materialType = typeof row?.materialType === 'string' ? row.materialType.trim().toLowerCase().replace(/[\s-]+/g, '_') : '';
      const description = typeof row?.description === 'string' ? row.description.trim() : '';
      const imageUrl = typeof row?.imageUrl === 'string' ? row.imageUrl.trim() : '';
      const rawCost = row?.unitCost;
      const unitCost = rawCost === '' || rawCost === undefined || rawCost === null ? 0 : Number(rawCost);
      const issues = [];

      if (!name) issues.push('Name is required.');
      if (!code) issues.push('Code is required.');
      if (!unit) issues.push('Unit is required.');
      if (!categoryName) issues.push('Category is required.');
      else if (!categoryByName.has(categoryName.toLowerCase())) issues.push(`Active category "${categoryName}" was not found.`);
      if (!['consumable', 'non_consumable'].includes(materialType)) issues.push('Material type must be consumable or non_consumable.');
      if (!Number.isFinite(unitCost) || unitCost < 0) issues.push('Unit cost must be zero or greater.');
      if (imageUrl && (imageUrl.length > 1000 || !/^https?:\/\/\S+$/i.test(imageUrl))) issues.push('Image URL must be a valid HTTP or HTTPS URL no longer than 1000 characters.');
      if (code && seenCodes.has(code)) issues.push(`Code duplicates CSV row ${seenCodes.get(code)}.`);
      else if (code) seenCodes.set(code, index + 2);

      return {
        row: Number.isInteger(row?.row) && row.row >= 2 ? row.row : index + 2,
        item: { name, code, category: categoryByName.get(categoryName.toLowerCase()), unit, materialType, description, imageUrl, unitCost },
        issues,
      };
    });

    const candidateCodes = [...new Set(normalizedRows.filter(({ item, issues }) => item.code && issues.length === 0).map(({ item }) => item.code))];
    if (candidateCodes.length) {
      const existingItems = await Item.find({
        code: { $in: candidateCodes.map((code) => new RegExp(`^${escapeRegex(code)}$`, 'i')) },
      }).select('code').lean();
      const existingCodes = new Set(existingItems.map((item) => item.code.toUpperCase()));
      for (const entry of normalizedRows) {
        if (entry.item.code && existingCodes.has(entry.item.code)) entry.issues.push(`Code "${entry.item.code}" already exists.`);
      }
    }

    const results = [];
    for (const entry of normalizedRows) {
      if (entry.issues.length) {
        results.push({ row: entry.row, success: false, code: entry.item.code, name: entry.item.name, message: entry.issues.join(' ') });
        continue;
      }

      const { item } = entry;
      let createdItem;
      try {
        createdItem = await Item.create({
          name: item.name,
          code: item.code,
          category: item.category._id,
          unit: item.unit,
          materialType: item.materialType,
          description: item.description,
          imageUrl: item.imageUrl,
          unitCost: item.unitCost,
        });
      } catch (error) {
        if (error.code === 11000) {
          results.push({ row: entry.row, success: false, code: entry.item.code, name: entry.item.name, message: `Code "${entry.item.code}" already exists.` });
          continue;
        }
        return next(error);
      }
      await AuditLog.create({
        actor: req.user._id,
        actorRole: req.user.role,
        actorDepartment: req.user.department,
        action: 'item.created',
        entity: 'Item',
        entityId: createdItem._id,
        newValue: createdItem.toObject(),
        description: 'Item created through bulk catalog upload.',
      });
      results.push({ row: entry.row, success: true, code: createdItem.code, name: createdItem.name });
    }

    const created = results.filter((result) => result.success).length;
    res.status(created ? 201 : 200).json({
      success: true,
      data: { results, summary: { total: results.length, created, failed: results.length - created } },
    });
  } catch (error) {
    next(error);
  }
};

export default { bulkCreateItems };
