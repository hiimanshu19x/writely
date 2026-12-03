import { Node, mergeAttributes, type Editor } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { MediaAttachment } from '@/types/note';
import MediaNodeView from './MediaNodeView';

export const MediaExtension = Node.create({
  name: 'mediaAttachment',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      mediaId: {
        default: '',
      },
      name: {
        default: 'Attachment',
      },
      mimeType: {
        default: 'application/octet-stream',
      },
      size: {
        default: 0,
      },
      category: {
        default: 'file',
      },
      duration: {
        default: null,
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="media-attachment"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-type': 'media-attachment' }, HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MediaNodeView);
  },
});

/**
 * Inserts a saved local MediaAttachment block into the Tiptap editor followed by an editable paragraph if needed.
 */
export function insertMediaAttachmentNode(editor: Editor, attachment: MediaAttachment): void {
  editor
    .chain()
    .focus()
    .insertContent([
      {
        type: 'mediaAttachment',
        attrs: {
          mediaId: attachment.id,
          name: attachment.name,
          mimeType: attachment.mimeType,
          size: attachment.size,
          category: attachment.category,
          duration: attachment.duration ?? null,
        },
      },
      {
        type: 'paragraph',
      },
    ])
    .run();
}

/**
 * Removes all inline Tiptap nodes referencing a specific mediaId from the current document.
 */
export function removeMediaAttachmentNodes(editor: Editor, mediaId: string): void {
  const { state, view } = editor;
  const positions: { from: number; to: number }[] = [];

  state.doc.descendants((node, pos) => {
    if (node.type.name === 'mediaAttachment' && node.attrs.mediaId === mediaId) {
      positions.push({ from: pos, to: pos + node.nodeSize });
    }
  });

  if (positions.length === 0) return;

  let tr = state.tr;
  for (let i = positions.length - 1; i >= 0; i--) {
    tr = tr.delete(positions[i].from, positions[i].to);
  }
  view.dispatch(tr);
}
