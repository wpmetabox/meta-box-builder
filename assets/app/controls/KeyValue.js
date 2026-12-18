import { Button } from "@wordpress/components";
import { RawHTML, useState } from "@wordpress/element";
import { __ } from "@wordpress/i18n";
import { ReactSortable } from 'react-sortablejs';
import { maybeArrayToObject, uniqid } from "../functions";
import DivRow from './DivRow';
import FieldInserter from './FieldInserter';

const KeyValue = ( {
	defaultValue,
	name,
	keyPlaceholder = __( 'Enter key', 'meta-box-builder' ),
	valuePlaceholder = __( 'Enter value', 'meta-box-builder' ),
	keys = [],
	values = [],
	description = '',
	className = 'og-attribute-wrapper',
	updateField,
	...rest
} ) => {
	const items = maybeArrayToObject( defaultValue, 'id' );
	const list = Object.values( items || {} );

	const add = () => {
		const newItem = { key: '', value: '', id: uniqid() };
		updateField( name, {
			...items,
			[ newItem.id ]: newItem,
		} );
	};

	const remove = id => {
		const newItems = { ...items };
		delete newItems[ id ];

		updateField( name, newItems );
	};

	const updateItem = ( id, prop, value ) => updateField( name, {
		...items,
		[ id ]: {
			...items[ id ],
			[ prop ]: value,
		}
	} );

	// ReactSortable calls setList on mount and adds meta props (chosen, selected) to items.
	// Rebuild from `items` by id to keep stored data unchanged, and skip if order is the same.
	const reorder = newList => {
		const newIds = newList.map( item => item.id );
		if ( newIds.length === list.length && newIds.every( ( id, i ) => id === list[ i ].id ) ) {
			return;
		}
		updateField( name, Object.fromEntries( newIds.map( id => [ id, items[ id ] ] ) ) );
	};

	return (
		<DivRow className={ className } { ...rest }>
			{ description && <RawHTML className="og-description">{ description }</RawHTML> }
			<ReactSortable
				list={ list }
				setList={ reorder }
				handle=".og-field-column--drag"
				animation={ 200 }
			>
				{
					list.map( item => (
						<Item
							key={ item.id }
							item={ item }
							remove={ remove }
							keysList={ keys }
							values={ `${ name }-values` }
							valuesList={ values }
							keyPlaceholder={ keyPlaceholder }
							valuePlaceholder={ valuePlaceholder }
							updateItem={ updateItem }
						/>
					) )
				}
			</ReactSortable>
			<Button variant="secondary" size="compact" onClick={ add } text={ __( '+ Add New', 'meta-box-builder' ) } />
		</DivRow>
	);
};

const Item = ( { keysList, valuesList, item, remove, keyPlaceholder, valuePlaceholder, updateItem } ) => {
	const [ values, setValues ] = useState( valuesList );

	const updateKey = ( inputRef, value ) => {
		inputRef.current.value = value;
		updateItem( item.id, 'key', value );

		const newValuesList = objectDepth( valuesList ) == 1 ? valuesList : ( Array.isArray( valuesList[ value ] ) ? valuesList[ value ] : valuesList[ 'default' ] );
		setValues( newValuesList || [] );
	};

	const updateValue = ( inputRef, value ) => {
		inputRef.current.value = value;
		updateItem( item.id, 'value', value );
	};

	return (
		<div className="og-attribute mb-ruleset__rule">
			<span
				className="og-field-column--drag dashicons dashicons-menu"
				style={ { cursor: 'move' } }
				title={ __( 'Drag to reorder', 'meta-box-builder' ) }
				aria-label={ __( 'Drag to reorder', 'meta-box-builder' ) }
			/>
			<FieldInserter placeholder={ keyPlaceholder } defaultValue={ item.key } items={ keysList } onSelect={ updateKey } onChange={ updateKey } />
			<FieldInserter placeholder={ valuePlaceholder } defaultValue={ item.value } items={ values } onSelect={ updateValue } onChange={ updateValue } />
			<Button variant="link" isDestructive={ true } onClick={ () => remove( item.id ) } text={ __( 'Remove', 'meta-box-builder' ) } />
		</div>
	);
};

const objectDepth = object => Object( object ) === object ? 1 + Math.max( -1, ...Object.values( object ).map( objectDepth ) ) : 0;

export default KeyValue;
