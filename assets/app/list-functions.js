import { __ } from '@wordpress/i18n';
import dotProp from 'dot-prop';
import { create } from 'zustand';
import useActiveField from './hooks/useActiveField';
import { ensureArray, maybeArrayToObject, remapFieldName, ucwords, uniqid } from './functions';
import useClipboard from './hooks/useClipboard';
import useColumns from './hooks/useColumns';
import useNavPanel from './hooks/useNavPanel';
import useSettings from './hooks/useSettings';

const areFieldsEqual = ( a, b ) => a.length === b.length && a.every( ( field, index ) => field._id === b[ index ]._id );

const createNewField = type => {
	const id = `${ type }_${ uniqid() }`;
	return {
		_id: id,
		_new: true,
		type,
		id,
		name: ucwords( type, '_' )
	};
};

const getPrefix = () => useSettings.getState().getPrefix() || '';

const remapConditionalLogic = ( conditionalLogic, remap ) => ( {
	...conditionalLogic,
	when: Object.fromEntries( Object.entries( maybeArrayToObject( conditionalLogic.when, 'id' ) ).map(
		( [ key, rule ] ) => [ key, { ...rule, name: remapFieldName( rule.name, remap ) } ]
	) ),
} );

// Copy and duplicate get a new id. A cut keeps its id so saved data stays linked.
const cloneField = ( source, remap, keepId ) => {
	const { fields: subFields, ...field } = structuredClone( source );
	const id = `${ field.type }_${ uniqid() }`;
	const newField = { ...field, _id: id, id: keepId ? field.id : id };

	if ( remap && field.conditional_logic?.when ) {
		newField.conditional_logic = remapConditionalLogic( field.conditional_logic, remap );
	}
	if ( field.columns && field.columns != 12 ) {
		useColumns.getState().addFieldId( id );
	}
	if ( field.type === 'group' ) {
		createList( {
			id,
			fields: ensureArray( subFields ).map( subField => cloneField( subField, remap, keepId ) ),
		} );
	}

	return newField;
};

const pasteInto = insert => {
	const { field: clipboard, setField } = useClipboard.getState();
	if ( !clipboard ) {
		return;
	}

	const keepId = clipboard.mode === 'cut';
	const field = cloneField( clipboard.value, {
		sourcePrefix: clipboard.prefix,
		prefix: getPrefix(),
		fieldIds: clipboard.fieldIds,
	}, keepId );

	// A cut can be pasted once.
	if ( keepId ) {
		setField( null );
	}

	insert( field );
	setFieldActive( field._id );
	useNavPanel.getState().setNavPanel( 'field-settings' );
	window.mbbShowNotification( __( 'Pasted.', 'meta-box-builder' ) );
};

const lists = new Map();

const createList = ( { id = '', fields = [] } ) => {
	if ( lists.has( id ) ) {
		return lists.get( id );
	}

	const list = create( ( set, get ) => ( {
		id,
		fields,

		addFieldAt: ( fieldType, position ) => {
			const { fields } = get();
			const { setNavPanel } = useNavPanel.getState();

			if ( position < 0 || position > fields.length ) {
				console.error( `%cInvalid position: ${ position }.`, 'color:red' );
				return;
			}

			const newField = createNewField( fieldType );

			set( state => {
				// Add field to the list
				const newFields = [
					...state.fields.slice( 0, position ),
					newField,
					...state.fields.slice( position )
				];

				return { fields: newFields };
			} );

			// Create a new list for group fields.
			if ( fieldType === 'group' ) {
				createList( {
					id: newField._id,
					fields: [],
				} );
			}

			setFieldActive( newField._id );
			setNavPanel( 'field-settings' );
		},
		addField: ( fieldType ) => get().addFieldAt( fieldType, get().fields.length ),
		prependField: ( fieldType ) => get().addFieldAt( fieldType, 0 ),
		addFieldBefore: ( fieldId, fieldType ) => get().addFieldAt( fieldType, get().fields.findIndex( f => f._id === fieldId ) ),
		addFieldAfter: ( fieldId, fieldType ) => get().addFieldAt( fieldType, get().fields.findIndex( f => f._id === fieldId ) + 1 ),
		insertFieldAt: ( field, position ) => set( state => ( {
			fields: [
				...state.fields.slice( 0, position ),
				field,
				...state.fields.slice( position ),
			],
		} ) ),
		duplicateField: fieldId => {
			const index = get().fields.findIndex( f => f._id === fieldId );
			if ( index < 0 ) {
				return;
			}

			const newField = cloneField( buildField( get().fields[ index ] ) );
			newField.name += __( ' (Copy)', 'meta-box-builder' );
			get().insertFieldAt( newField, index + 1 );
		},
		pasteFieldAt: ( fieldId, offset ) => {
			const index = get().fields.findIndex( f => f._id === fieldId );
			if ( index < 0 ) {
				return;
			}
			pasteInto( field => get().insertFieldAt( field, index + offset ) );
		},
		pasteField: () => pasteInto( field => get().insertFieldAt( field, get().fields.length ) ),
		removeField: ( fieldId ) => {
			const { navPanel, setNavPanel } = useNavPanel.getState();
			const { removeFieldId } = useColumns.getState();

			// Get the current list state before removing the field
			const currentState = get();
			const currentIndex = currentState.fields.findIndex( f => f._id === fieldId );
			const isCurrentActive = useActiveField.getState().fieldId === fieldId;
			const isCurrentListGroup = currentState.id !== 'root';

			// Remove the field
			set( state => ( {
				fields: state.fields.filter( f => f._id !== fieldId )
			} ) );
			removeFieldId( fieldId );

			if ( !isCurrentActive ) {
				return;
			}

			// Handle active field logic after deletion
			const newState = get();
			let newActiveFieldId = null;

			if ( newState.fields.length > 0 ) {
				// If there are remaining fields, try to set the next field as active
				if ( currentIndex < newState.fields.length ) {
					// Next field exists
					newActiveFieldId = newState.fields[ currentIndex ]._id;
				} else if ( currentIndex > 0 ) {
					// No next field, but previous field exists
					newActiveFieldId = newState.fields[ currentIndex - 1 ]._id;
				}
			}

			if ( newActiveFieldId ) {
				// Set the new active field
				setFieldActive( newActiveFieldId );
			} else if ( isCurrentListGroup ) {
				// No fields left in group, set the group as active
				setFieldActive( currentState.id );
			} else {
				// Root list with no fields, set nav panel to field-group-settings
				setNavPanel( 'field-group-settings' );
			}
		},
		updateField: ( fieldId, key, value ) => {
			const field = get().fields.find( f => f._id === fieldId );
			if ( !field ) {
				return;
			}

			// Get the current value using dot notation, to be able to update nested properties.
			const currentValue = dotProp.get( field, key );

			// Don't update if the value is the same
			if ( currentValue === value ) {
				return;
			}

			// If changing to group type, create a new list for the field
			if ( key === 'type' && value === 'group' && currentValue !== 'group' ) {
				createList( {
					id: fieldId,
					fields: [],
				} );
			}

			// Create a deep clone of the field to avoid reference issues
			const updatedField = structuredClone( field );

			// Set the value using dot notation to work with nested properties like admin_columns, tooltip, etc.
			dotProp.set( updatedField, key, value );

			set( state => ( {
				fields: state.fields.map( f =>
					f._id === fieldId ? updatedField : f
				)
			} ) );

			if ( key === 'columns' ) {
				const { removeFieldId, addFieldId } = useColumns.getState();
				if ( value == 12 || !value ) {
					removeFieldId( fieldId );
				} else {
					addFieldId( fieldId );
				}
			}
		},
		moveFieldUp: ( fieldId ) => set( state => {
			const index = state.fields.findIndex( f => f._id === fieldId );
			if ( index <= 0 ) {
				return state;
			}

			let newFields = [ ...state.fields ];
			[ newFields[ index - 1 ], newFields[ index ] ] = [ newFields[ index ], newFields[ index - 1 ] ];

			return { fields: newFields };
		} ),
		moveFieldDown: ( fieldId ) => set( state => {
			const index = state.fields.findIndex( f => f._id === fieldId );
			if ( index >= state.fields.length - 1 ) {
				return state;
			}

			let newFields = [ ...state.fields ];
			[ newFields[ index ], newFields[ index + 1 ] ] = [ newFields[ index + 1 ], newFields[ index ] ];

			return { fields: newFields };
		} ),
		setFields: ( fields ) => {
			if ( areFieldsEqual( get().fields, fields ) ) {
				return;
			}

			set( { fields } );
		},
	} ) );

	lists.set( id, list );
	return list;
};

const getList = id => {
	if ( lists.has( id ) ) {
		return lists.get( id );
	}
	console.error( `%cList with id "${ id }" not found.`, 'color:red' );
};

// Process a field to include sub-fields for groups.
const buildField = field => {
	// Deep clone the field to avoid reference issues
	const processedField = { ...field };

	// Temporary keys used in the builder.
	delete processedField._new;
	delete processedField._id_changed;
	delete processedField._original_id;

	// Temporary keys used by SortableJS.
	delete processedField.chosen;
	delete processedField.selected;

	// If it's a group field, get its sub-fields
	if ( field.type === 'group' && lists.has( field._id ) ) {
		processedField.fields = lists.get( field._id ).getState().fields.map( buildField );
	}

	return processedField;
};

export const buildFieldsTree = () => {
	// Get all root fields first
	const rootFields = lists.has( 'root' )
		? [ ...lists.get( 'root' ).getState().fields ]
		: [];

	// Process all root fields
	return rootFields.map( buildField );
};

export const copyField = ( field, mode ) => {
	useClipboard.getState().setField( {
		mode,
		prefix: getPrefix(),
		fieldIds: [ ...lists.values() ].flatMap( list => list.getState().fields ).map( item => item.id ).filter( Boolean ),
		value: buildField( field ),
	} );

	// Remove the field now so a paste cannot land inside it.
	if ( mode === 'cut' ) {
		findFieldList( field._id ).getState().removeField( field._id );
	}
};

// Parse fields and put into the lists.
// Recursively put groups' fields into other lists.
const parseLists = ( obj, listId ) => {
	let fields = ensureArray( obj.fields );
	fields = fields.filter( field => field.type );

	createList( { id: listId, fields } );

	fields.forEach( field => {
		if ( field.type === 'group' ) {
			parseLists( field, field._id );
		}
	} );
};
parseLists( MbbApp, 'root' );

const findFieldList = fieldId => [ ...lists.values() ].find( list => list.getState().fields.some( field => field._id === fieldId ) );

const setFieldActive = fieldId => useActiveField.getState().setFieldActive( fieldId );

export const isInGroup = fieldId => {
	const list = findFieldList( fieldId );
	return list && list.getState().id !== 'root';
};

const fieldIdsWithCustomColumns = [ ...lists.values() ]
	.flatMap( store => store.getState().fields )
	.filter( field => field.columns && field.columns != 12 )
	.map( field => field._id );

useColumns.getState().init( fieldIdsWithCustomColumns );

export { lists };

export default getList;
