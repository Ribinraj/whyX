import { BadRequestException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma';

interface QuoteMediaField {
  id: string;
  label: string;
  fieldType: string;
  required: boolean;
  validation: Prisma.JsonValue;
}

interface QuoteAnswer {
  fieldId: string;
  value: unknown;
}

export function extractQuoteMediaKeys(fields: QuoteMediaField[], answers: QuoteAnswer[]): string[] {
  const mediaKeys = answers.flatMap((answer) => {
    const field = fields.find((candidate) => candidate.id === answer.fieldId);
    if (!field || !isMediaField(field.fieldType)) return [];
    const keys = keysForValue(field.fieldType, answer.value);
    const { min, max } = mediaCountLimits(field.fieldType, field.required, field.validation);
    if (keys.length < min || (max !== null && keys.length > max)) {
      const countMessage = max === null ? `at least ${min}` : `between ${min} and ${max}`;
      const noun = max === 1 || (max === null && min === 1) ? 'photo' : 'photos';
      throw new BadRequestException({
        code: 'INVALID_QUOTE_MEDIA_COUNT',
        message: `Upload ${countMessage} ${noun} for ${field.label}.`,
      });
    }
    return keys;
  });
  if (new Set(mediaKeys).size !== mediaKeys.length) {
    throw new BadRequestException({
      code: 'DUPLICATE_QUOTE_MEDIA',
      message: 'Each uploaded photo may be used only once.',
    });
  }
  return mediaKeys;
}

function isMediaField(fieldType: string): boolean {
  return fieldType === 'IMAGE_UPLOAD' || fieldType === 'MULTIPLE_IMAGE_UPLOAD';
}

function keysForValue(fieldType: string, value: unknown): string[] {
  const values = fieldType === 'IMAGE_UPLOAD' && typeof value === 'string' ? [value] : value;
  if (!Array.isArray(values) || values.some((key) => typeof key !== 'string' || key.trim().length === 0)) {
    throw new BadRequestException({
      code: 'INVALID_QUOTE_MEDIA_ANSWER',
      message: 'Quote photo answers must contain uploaded storage keys.',
    });
  }
  return values as string[];
}

function mediaCountLimits(
  fieldType: string,
  required: boolean,
  validation: Prisma.JsonValue,
): { min: number; max: number | null } {
  const rules =
    validation && typeof validation === 'object' && !Array.isArray(validation)
      ? (validation as Prisma.JsonObject)
      : {};
  const exactCount = nonNegativeInteger(rules.count ?? rules.fileCount);
  const configuredMin = nonNegativeInteger(rules.minItems ?? rules.minCount ?? rules.minFiles);
  const configuredMax = nonNegativeInteger(rules.maxItems ?? rules.maxCount ?? rules.maxFiles);
  const min = Math.max(required ? 1 : 0, exactCount ?? configuredMin ?? 0);
  const max = exactCount ?? configuredMax ?? (fieldType === 'IMAGE_UPLOAD' ? 1 : null);
  if (max !== null && max < min) {
    throw new BadRequestException({
      code: 'INVALID_QUOTE_MEDIA_CONFIGURATION',
      message: 'The quote photo field is not configured correctly.',
    });
  }
  return { min, max };
}

function nonNegativeInteger(value: Prisma.JsonValue | undefined): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;
}
