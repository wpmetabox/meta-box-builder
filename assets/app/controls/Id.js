import { RawHTML, useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from "@wordpress/i18n";
import useAllFields from '../hooks/useAllFields';
import { useFetch } from "../hooks/useFetch";
import { hasField } from '../list-functions';
import useSettings from '../hooks/useSettings';
import DivRow from './DivRow';

// Pattern to match invalid characters (anything not a-z, A-Z, 0-9, dash, underscore)
const invalidCharacters = /[^a-zA-Z0-9_-]/g;

const Id = ( { field, componentId, updateField, ...rest } ) => {
	const getPrefix = useSettings( state => state.getPrefix );
	const prefix = getPrefix();
	const { data: ids } = useFetch( { api: 'fields-ids', defaultValue: [] } );
	const fieldIds = useAllFields().map( item => item._id ).join();
	const [ existingFieldGroup, setExistingFieldGroup ] = useState( {} );
	const [ duplicate, setDuplicate ] = useState( false );
	const inputRef = useRef();
	const preventedKeypressRef = useRef( false );

	// Prevent the default behavior of "Enter" key and restrict character input
	const handleKeyDown = e => {
		preventedKeypressRef.current = false; // Reset flag

		if ( e.key === 'Enter' ) {
			e.preventDefault();
			preventedKeypressRef.current = true;
			return;
		}

		// Allow control keys (backspace, delete, arrow keys, etc.)
		const controlKeys = [
			'Backspace', 'Delete', 'ArrowLeft', 'ArrowRight',
			'Home', 'End'
		];

		if ( controlKeys.includes( e.key ) ) {
			return;
		}

		// Allow Ctrl/Cmd combinations (copy, paste, select all, etc.)
		if ( e.ctrlKey || e.metaKey ) {
			return;
		}

		// Only allow alphanumeric characters, dashes, and underscores
		if ( invalidCharacters.test( e.key ) ) {
			e.preventDefault();
			preventedKeypressRef.current = true;
		}
	};

	const handleChange = e => {
		// If we just prevented a keypress, don't process the input event
		if ( preventedKeypressRef.current ) {
			preventedKeypressRef.current = false;
			return;
		}

		const input = e.target;
		const content = input.value || '';
		const filteredContent = content.replace( invalidCharacters, '' );

		if ( content !== filteredContent ) {
			// Store the current cursor position
			const cursorPosition = input.selectionStart || 0;

			// Set the filtered value
			input.value = filteredContent;

			// Calculate new cursor position after filtering
			const textBeforeCursor = content.substring( 0, cursorPosition );
			const filteredTextBeforeCursor = textBeforeCursor.replace( invalidCharacters, '' );
			const newCursorPosition = Math.min( filteredTextBeforeCursor.length, filteredContent.length );

			// Restore cursor position
			input.setSelectionRange( newCursorPosition, newCursorPosition );
		}

		updateField( 'id', filteredContent );
		updateField( '_id_changed', true );
		checkDuplicateId( filteredContent );
	};

	// A field deleted in this field group stays in the saved list until the next save.
	const countsAsDuplicate = existing => {
		const postId = existing.link && new URL( existing.link, location.href ).searchParams.get( 'post' );
		const inThisGroup = postId === document.querySelector( '#post_ID' ).value;
		return !inThisGroup || hasField( existing._id );
	};

	const checkDuplicateId = value => {
		const finalId = prefix + value;
		const existing = ids[ finalId ];
		const isDuplicate = existing && existing._id !== field._id && countsAsDuplicate( existing );

		setExistingFieldGroup( isDuplicate ? existing : {} );
		setDuplicate( !!isDuplicate );
	};

	// Pasted fields keep their IDs. The saved list changes only on save, so re-check when a field is added or removed.
	useEffect( () => checkDuplicateId( field.id ), [ ids, fieldIds ] );

	// Only update the content if it's different from the current value
	useEffect( () => {
		if ( inputRef.current && inputRef.current.value !== field.id ) {
			// Ensure the field value also only contains allowed characters
			const cleanedValue = ( field.id || '' ).replace( invalidCharacters, '' );
			inputRef.current.value = cleanedValue;

			// Update the field if it was cleaned
			if ( cleanedValue !== field.id ) {
				updateField( 'id', cleanedValue );
			}
		}
	}, [ field.id ] );

	return (
		<DivRow htmlFor={ componentId } { ...rest }>
			<input
				ref={ inputRef }
				type="text"
				id={ componentId }
				defaultValue={ field.id }
				onKeyDown={ handleKeyDown }
				onInput={ handleChange }
				pattern="[A-Za-z0-9\-_]+"
			/>
			{
				duplicate &&
				<RawHTML className="og-description og-error">
					{
						sprintf(
							__( 'This ID already exists in the field group <a href="%s">%s</a>, please change it or edit that field group to avoid duplication.', 'meta-box-builder' ),
							existingFieldGroup.link,
							existingFieldGroup.title
						)
					}
				</RawHTML>
			}
		</DivRow>
	);
};

export default Id;