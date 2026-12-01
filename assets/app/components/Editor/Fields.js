import { RawHTML, useCallback, useEffect, useRef } from "@wordpress/element";
import { __ } from "@wordpress/i18n";
import { ReactSortable } from 'react-sortablejs';
import useFieldTypes from "../../hooks/useFieldTypes";
import getList from "../../list-functions";
import AddFieldButton from "./AddFieldButton";
import Field from './Field';

const toolbarOpen = field => field.querySelector( ':scope > .mb-toolbar.mb-toolbar--open' );

// An open options menu is portaled, but its position follows the toggle. Keep that toolbar laid out.
const hideToolbar = field => {
	field.classList.remove( 'mb-field--hover' );
	const toolbar = field.querySelector( ':scope > .mb-toolbar' );
	if ( toolbar?.classList.contains( 'mb-toolbar--open' ) ) {
		return;
	}
	toolbar?.classList.remove( 'mb-toolbar--show' );
};

const Fields = () => {
	const { fields, ...fieldActions } = getList( 'root' )();

	// Don't render any field if fields data is not available.
	const { fieldTypes, fetch, fetched } = useFieldTypes();

	const editorRef = useRef();
	const hoveredRef = useRef( null );

	useEffect( () => {
		if ( !fetched ) {
			fetch();
		}
	}, [] );

	// Toolbar & resize handle visibility via direct DOM manipulation — no React re-renders.
	const handleMouseOver = useCallback( e => {
		const field = e.target.closest( '.mb-field' );
		if ( !field || field === hoveredRef.current ) {
			return;
		}

		hoveredRef.current && hideToolbar( hoveredRef.current );

		hoveredRef.current = field;

		// Show current field's toolbar and resize handle.
		field.querySelector( ':scope > .mb-toolbar' )?.classList.add( 'mb-toolbar--show' );
		field.classList.add( 'mb-field--hover' );
	}, [] );

	const handleMouseOut = useCallback( e => {
		const field = e.target.closest( '.mb-field' );
		if ( !field || !hoveredRef.current || field.contains( e.relatedTarget ) ) {
			return;
		}

		hideToolbar( field );
		if ( toolbarOpen( field ) ) {
			return;
		}
		hoveredRef.current = null;
	}, [] );

	if ( Object.keys( fieldTypes ).length === 0 ) {
		return <div className="mb-editor__empty">{ __( 'Loading fields, please wait...', 'meta-box-builder' ) }</div>;
	}

	const handleAdd = e => {
		// Only handle when drag from the Add Field panel.
		// We need to add a field manually at the given position.
		if ( e.from.classList.contains( 'mb-add-field__list' ) ) {
			fieldActions.addFieldAt( e.item.dataset.type, e.newDraggableIndex );
		}
	};

	// If we drag a field type from the Add New panel, it won't have a proper format as a field object
	// As we manually added the field with a correct format in the handleAdd() function above
	// We need to remove the auto-added item by SortableJS.
	const setList = list => fieldActions.setFields( [ ...list ].filter( f => f?._id !== undefined ) );

	return (
		<div className="mb-editor" ref={ editorRef } onMouseOver={ handleMouseOver } onMouseOut={ handleMouseOut }>
			{
				fields.length === 0
					? <RawHTML className="mb-editor__empty">{ __( 'There are no fields here. Click the <strong>+ Add Field</strong> to add a new field.', 'meta-box-builder' ) }</RawHTML>
					: <ReactSortable
						delay={ 0 }
						delayOnTouchOnly={ false }
						touchStartThreshold={ 0 }
						animation={ 200 }
						invertSwap={ true }
						group={ {
							name: 'root',
							pull: true, // Allow to drag fields to other lists
							put: true, // Allow to receive fields from other lists
						} }
						list={ fields }
						setList={ setList }
						onAdd={ handleAdd }
						className="mb-fields"
					>
						{
							fields.map( field => <Field
								key={ field._id }
								field={ field }
								{ ...fieldActions }
							/> )
						}
					</ReactSortable>
			}
			<AddFieldButton { ...fieldActions } />
		</div>
	);
};

export default Fields;
